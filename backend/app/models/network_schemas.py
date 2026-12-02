# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Request and response validation contracts for building a reply network from uploaded data
# Key Interface/Contract: Consumed by routes/network.py and services/network_build.py; the response nodes and edges
#   use the same shape as GET /cascades/network, so frontend/src/components/Charts/NetworkGraph.jsx can draw both

from typing import List, Literal

from pydantic import BaseModel, Field, model_validator

# Same limits as the Batch page sends at most: 500 rows means at most 500 users and 500 reply links.
# A little headroom, so another client can send a slightly bigger graph, but not one that would stall the server.
MAX_USERS = 2000
MAX_EDGES = 5000
USER_ID_PATTERN = r"^[A-Za-z0-9_.:\-]{1,64}$"


class NetworkUserIn(BaseModel):
    id: str = Field(..., pattern=USER_ID_PATTERN, description="User id as written in the uploaded file (letters, digits, _ . : -)")
    veracity: Literal["factual", "misinformation"] = Field(
        ..., description="'misinformation' when the model flagged at least one of this user's posts"
    )


class NetworkEdgeIn(BaseModel):
    source: str = Field(..., pattern=USER_ID_PATTERN, description="The user who replied")
    target: str = Field(..., pattern=USER_ID_PATTERN, description="The user who was replied to")
    weight: float = Field(default=1.0, gt=0, le=1_000_000, description="Number of replies between the two users")


class NetworkBuildRequest(BaseModel):
    users: List[NetworkUserIn] = Field(..., min_length=1, max_length=MAX_USERS)
    edges: List[NetworkEdgeIn] = Field(default_factory=list, max_length=MAX_EDGES)

    @model_validator(mode="after")
    def check_references(self):
        # Each message names the first offending item and its position, so the caller can find it.
        seen = set()
        for i, user in enumerate(self.users):
            if user.id in seen:
                raise ValueError(f"users[{i}]: user id '{user.id}' is listed more than once.")
            seen.add(user.id)
        for i, edge in enumerate(self.edges):
            if edge.source == edge.target:
                raise ValueError(f"edges[{i}]: a user cannot be linked to itself ('{edge.source}').")
            for end in (edge.source, edge.target):
                if end not in seen:
                    raise ValueError(f"edges[{i}]: user id '{end}' is not in the users list.")
        return self


class BuiltNode(BaseModel):
    id: str
    label: str
    community: int = Field(..., ge=0, description="Louvain community; 0 is the largest")
    veracity: str
    degree: int = Field(..., ge=0, description="Number of distinct users this user exchanged replies with")


class BuiltEdge(BaseModel):
    source: str
    target: str
    weight: float = Field(..., description="Replies exchanged in either direction")


class NetworkBuildResponse(BaseModel):
    nodes: List[BuiltNode]
    edges: List[BuiltEdge]
    communities: int = Field(..., ge=0, description="Number of Louvain communities (a user with no links is its own)")
    modularity: float = Field(..., description="Louvain modularity Q of the partition; 0 when there are no links")
