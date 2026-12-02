# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Endpoint that builds a reply network, with Louvain communities, from data the user uploaded
# Key Interface/Contract: POST /network/build implementing NetworkBuildRequest/NetworkBuildResponse
#   (see models/network_schemas.py); called by the Batch page after a run on a CSV with reply columns

from fastapi import APIRouter

from app.models.network_schemas import NetworkBuildRequest, NetworkBuildResponse
from app.services.network_build import build_network

router = APIRouter(prefix="/network", tags=["Network"])


# A plain `def`: Louvain on a few thousand links takes milliseconds, but it is CPU work, so it runs in a
# worker thread instead of blocking the event loop.
@router.post("/build", response_model=NetworkBuildResponse)
def build_reply_network(body: NetworkBuildRequest):
    """
    Build an undirected reply graph from users (with the model's verdict) and reply links, then group the users
    into Louvain communities (seed 42). Replies in both directions between two users add up to one link.
    Bad input (duplicate user, link to an unknown user, a user linked to itself, too many items) returns 422.
    """
    return build_network(body.users, body.edges)
