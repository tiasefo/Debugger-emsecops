from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import asyncio
import json
import uuid
from datetime import datetime
import structlog
import os
from dotenv import load_dotenv

load_dotenv()

logger = structlog.get_logger()

app = FastAPI(
    title="DevSecOps Ingest API",
    description="OpenTelemetry data ingestion service",
    version="1.0.0"
)

# FIX C-8: allow_origins cannot be ["*"] when allow_credentials=True — browsers reject it.
# Origins are read from the ALLOWED_ORIGINS env var (comma-separated list).
# Fall back to localhost for development only.
_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173")
allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class OTLPTrace(BaseModel):
    trace_id: str
    spans: List[Dict[str, Any]]
    resource: Dict[str, Any]

class OTLPMetric(BaseModel):
    name: str
    value: float
    labels: Dict[str, str]
    timestamp: datetime

class OTLPLog(BaseModel):
    timestamp: datetime
    level: str
    message: str
    context: Dict[str, Any]
    trace_id: Optional[str] = None

class IngestResponse(BaseModel):
    success: bool
    message: str
    trace_id: Optional[str] = None

async def get_db_connection():
    # TODO: Implement actual database connection
    pass

# FIX H-7: FastAPI converts parameter name underscores to hyphens for header lookup.
# `api_key` looks for header `api-key`, but clients send `X-API-Key`.
# Use the explicit alias to match the correct header name.
async def verify_api_key(x_api_key: str = Header(..., alias="X-API-Key")):
    if not x_api_key or not x_api_key.startswith("dk_"):
        raise HTTPException(status_code=401, detail="Invalid API key")
    return x_api_key

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ingest-api",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.post("/v1/traces", response_model=IngestResponse)
async def ingest_traces(
    traces: List[OTLPTrace],
    api_key: str = Depends(verify_api_key)
):
    """Receive and process OpenTelemetry trace data"""
    try:
        trace_id = str(uuid.uuid4())
        for trace in traces:
            logger.info("Processing trace", trace_id=trace.trace_id, span_count=len(trace.spans))
            # TODO: Store traces in database
            # TODO: Forward to observability collector
        logger.info("Traces ingested successfully", total_traces=len(traces))
        return IngestResponse(
            success=True,
            message=f"Successfully ingested {len(traces)} traces",
            trace_id=trace_id
        )
    except Exception as e:
        logger.error("Failed to ingest traces", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to ingest traces")

@app.post("/v1/metrics", response_model=IngestResponse)
async def ingest_metrics(
    metrics: List[OTLPMetric],
    api_key: str = Depends(verify_api_key)
):
    """Receive and process OpenTelemetry metric data"""
    try:
        trace_id = str(uuid.uuid4())
        for metric in metrics:
            logger.info("Processing metric", name=metric.name, value=metric.value)
            # TODO: Store metrics in VictoriaMetrics
            # TODO: Forward to observability collector
        logger.info("Metrics ingested successfully", total_metrics=len(metrics))
        return IngestResponse(
            success=True,
            message=f"Successfully ingested {len(metrics)} metrics",
            trace_id=trace_id
        )
    except Exception as e:
        logger.error("Failed to ingest metrics", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to ingest metrics")

@app.post("/v1/logs", response_model=IngestResponse)
async def ingest_logs(
    logs: List[OTLPLog],
    api_key: str = Depends(verify_api_key)
):
    """Receive and process OpenTelemetry log data"""
    try:
        trace_id = str(uuid.uuid4())
        for log in logs:
            logger.info("Processing log", level=log.level, message=log.message[:100])
            # TODO: Store logs in Loki
            # TODO: Forward to observability collector
        logger.info("Logs ingested successfully", total_logs=len(logs))
        return IngestResponse(
            success=True,
            message=f"Successfully ingested {len(logs)} logs",
            trace_id=trace_id
        )
    except Exception as e:
        logger.error("Failed to ingest logs", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to ingest logs")

@app.post("/v1/batch", response_model=IngestResponse)
async def batch_ingest(
    data: Dict[str, Any],
    api_key: str = Depends(verify_api_key)
):
    """Batch ingest traces, metrics, and logs"""
    try:
        trace_id = str(uuid.uuid4())
        results = {"traces": 0, "metrics": 0, "logs": 0}

        if "traces" in data:
            trace_data = [OTLPTrace(**trace) for trace in data["traces"]]
            results["traces"] = len(trace_data)

        if "metrics" in data:
            metric_data = [OTLPMetric(**metric) for metric in data["metrics"]]
            results["metrics"] = len(metric_data)

        if "logs" in data:
            log_data = [OTLPLog(**log) for log in data["logs"]]
            results["logs"] = len(log_data)

        logger.info("Batch ingestion completed", **results)
        return IngestResponse(
            success=True,
            message=f"Batch ingestion completed: {results}",
            trace_id=trace_id
        )
    except Exception as e:
        logger.error("Failed to batch ingest", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to batch ingest")

if __name__ == "__main__":
    import uvicorn
    # FIX M-14: reload=True is development-only. Controlled via env var.
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=3000,
        reload=os.getenv("UVICORN_RELOAD", "false").lower() == "true",
        log_level="info"
    )
