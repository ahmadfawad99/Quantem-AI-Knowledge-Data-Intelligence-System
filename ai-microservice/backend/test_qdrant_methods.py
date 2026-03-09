from qdrant_client import QdrantClient
from qdrant_client.http import models
client = QdrantClient(path="qdrant_storage_v2")
# Try to use query_points
try:
    res = client.query_points(
        collection_name="test_col",
        query=[0.1]*3072, # example
        limit=5
    )
    print("query_points worked")
except Exception as e:
    print(f"query_points failed: {e}")

try:
    res = client.search(
        collection_name="test_col",
        query_vector=[0.1]*3072,
        limit=5
    )
    print("search worked")
except Exception as e:
    print(f"search failed: {e}")
