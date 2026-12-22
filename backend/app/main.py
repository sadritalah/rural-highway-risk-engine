"""FastAPI application entrypoint and service container."""

from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.adapters.speed_provider import SpeedProvider, UnavailableSpeedProvider
from app.adapters.weather_provider import (
    DemoFixtureWeatherProvider,
    UnavailableWeatherProvider,
    WeatherProvider,
)
from app.api.deps import ApiError
from app.api.health import router as health_router
from app.api.packages import router as packages_router
from app.api.risk import router as risk_router
from app.api.segments import router as segments_router
from app.core.config import settings
from app.core.logging import configure_logging
from app.data.seed_demo_data import seed_repository
from app.models.advisory import ErrorDetail, ErrorResponse
from app.repositories.segment_repository import SegmentRepository
from app.services.advisory_builder import AdvisoryBuilder
from app.services.package_builder import PackageBuilder
from app.services.risk_engine import RiskEngine
from app.services.segment_matcher import SegmentMatcher


@dataclass
class ServiceContainer:
    """Holds initialized backend services and providers."""

    segment_repo: SegmentRepository
    segment_matcher: SegmentMatcher
    risk_engine: RiskEngine
    advisory_builder: AdvisoryBuilder
    package_builder: PackageBuilder
    weather_provider: WeatherProvider
    speed_provider: SpeedProvider


def build_default_container(db_path: Optional[str] = None) -> ServiceContainer:
    """Construct default service container from settings."""
    repo = SegmentRepository(db_path=db_path or settings.resolve_path(settings.sqlite_db_path))
    seed_repository(repo)

    if settings.weather_provider_mode == "demo_fixture":
        weather_provider: WeatherProvider = DemoFixtureWeatherProvider()
    else:
        weather_provider = UnavailableWeatherProvider()

    speed_provider: SpeedProvider = UnavailableSpeedProvider()

    return ServiceContainer(
        segment_repo=repo,
        segment_matcher=SegmentMatcher(),
        risk_engine=RiskEngine(),
        advisory_builder=AdvisoryBuilder(),
        package_builder=PackageBuilder(repo),
        weather_provider=weather_provider,
        speed_provider=speed_provider,
    )


def create_app(container: Optional[ServiceContainer] = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    configure_logging(settings.log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if not hasattr(app.state, "container") or app.state.container is None:
            app.state.container = container or build_default_container()
        yield
        if hasattr(app.state, "container") and app.state.container is not None:
            app.state.container.segment_repo.close()

    app = FastAPI(
        title="Rural Highway Risk Engine API",
        version=settings.risk_model_version,
        description="Context-aware rural-road risk advisory prototype (non-certified decision support).",
        lifespan=lifespan,
    )

    if container is not None:
        app.state.container = container

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.exception_handler(ApiError)
    async def handle_api_error(_request: Request, exc: ApiError) -> JSONResponse:
        body = ErrorResponse(
            error=ErrorDetail(
                code=exc.code,
                message=exc.message,
                request_id=exc.request_id,
            )
        )
        return JSONResponse(status_code=exc.status_code, content=body.model_dump())

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        errors = exc.errors()
        is_coord_err = any(
            any(loc in ("latitude", "longitude") for loc in err.get("loc", ()))
            for err in errors
        )
        code = "INVALID_COORDINATES" if is_coord_err else "VALIDATION_ERROR"
        first_msg = errors[0].get("msg", "Request validation failed.") if errors else "Request validation failed."
        body = ErrorResponse(
            error=ErrorDetail(
                code=code,
                message=first_msg,
                request_id=f"req-{uuid.uuid4().hex[:8]}",
            )
        )
        return JSONResponse(status_code=422, content=body.model_dump())

    app.include_router(health_router)
    app.include_router(segments_router)
    app.include_router(risk_router)
    app.include_router(packages_router)

    return app


app = create_app()
