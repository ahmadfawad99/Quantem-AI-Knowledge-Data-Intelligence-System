from qdrant_client import QdrantClient
client = QdrantClient(path="qdrant_storage_v2")
print("Trying query_points...")
try:
    # We need to use query_points if that's the new standard
    # But wait, search SHOULD be there.
    # Maybe it's a version mismatch but Version 1.17 should definitely have it.
    import inspect
    print(f"Is search a method? {hasattr(client, 'search')}")
    # Let's try to find any search related methods
    for attr in dir(client):
        if 'search' in attr.lower():
            print(f"Found search-like: {attr}")
except Exception as e:
    print(f"Error checking: {e}")

client.close()
