# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Endpoint handlers for cascade statistics, the D3 network graph, and community summaries
# Key Interface/Contract: GET /cascades/stats, /cascades/network, /cascades/communities, /cascades/communities/summary,
#   consumed by the frontend Analytics and Network pages

from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import (
    CascadeNetworkResponse,
    CascadeStatsResponse,
    CommunityStat,
    CommunitySummaryResponse,
)
from app.services import analytics
from app.services.analytics import DataNotFoundError

router = APIRouter(prefix="/cascades", tags=["Cascades"])


@router.get("/stats", response_model=CascadeStatsResponse)
async def get_cascade_stats():
    """Statistical summary of the PHEME cascades (count, mean depth, mean size, events)."""
    try:
        return analytics.get_cascade_stats()
    except DataNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/network", response_model=CascadeNetworkResponse)
async def get_cascade_network(
    community: Optional[int] = Query(default=None, ge=0, description="Only return this Louvain community"),
):
    """
    Force-directed graph data: nodes (with Louvain community and veracity) and weighted edges.
    Pass ?community=N to filter. An unknown community returns 404.
    """
    try:
        graph = analytics.get_network(community)
    except DataNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    if community is not None and not graph["nodes"]:
        raise HTTPException(status_code=404, detail=f"Community {community} not found in the network sample.")
    return graph


@router.get("/communities", response_model=List[CommunityStat])
async def get_top_communities():
    """Communities with the highest share of false-rumour participation."""
    try:
        return analytics.get_top_communities()
    except DataNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/communities/summary", response_model=CommunitySummaryResponse)
async def get_community_summary():
    """Headline Louvain numbers: number of communities, modularity, overall false share."""
    try:
        return analytics.get_community_summary()
    except DataNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
