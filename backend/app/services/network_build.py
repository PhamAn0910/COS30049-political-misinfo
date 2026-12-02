# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Turn uploaded users and reply links into a weighted graph and find its Louvain communities
# Key Interface/Contract: `build_network(users, edges) -> dict` matching models/network_schemas.NetworkBuildResponse;
#   called by routes/network.py

from typing import List

import networkx as nx

from app.models.network_schemas import NetworkEdgeIn, NetworkUserIn

# Same seed and resolution as notebooks/06_community_detection.ipynb, so a given graph always splits the same way.
SEED = 42
RESOLUTION = 1.0


def build_network(users: List[NetworkUserIn], edges: List[NetworkEdgeIn]) -> dict:
    graph = nx.Graph()
    graph.add_nodes_from(u.id for u in users)
    # Replies are undirected here: A->B and B->A both add to the same link, as in the Network page's graph.
    for e in edges:
        if graph.has_edge(e.source, e.target):
            graph[e.source][e.target]["weight"] += e.weight
        else:
            graph.add_edge(e.source, e.target, weight=e.weight)

    # Largest community first, ties broken by the smallest user id, so the numbering is stable between runs.
    communities = sorted(
        nx.community.louvain_communities(graph, weight="weight", resolution=RESOLUTION, seed=SEED),
        key=lambda c: (-len(c), min(c)),
    )
    community_of = {user: i for i, members in enumerate(communities) for user in members}
    # Modularity divides by the total link weight, so a graph with no links has no meaningful Q: report 0.
    modularity = (
        nx.community.modularity(graph, communities, weight="weight", resolution=RESOLUTION)
        if graph.number_of_edges() > 0
        else 0.0
    )

    return {
        "nodes": [
            {
                "id": u.id,
                "label": u.id,
                "community": community_of[u.id],
                "veracity": u.veracity,
                "degree": graph.degree(u.id),
            }
            for u in users
        ],
        "edges": [{"source": a, "target": b, "weight": d["weight"]} for a, b, d in graph.edges(data=True)],
        "communities": len(communities),
        "modularity": round(float(modularity), 4),
    }
