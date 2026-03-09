from qdrant_client import QdrantClient
client = QdrantClient(path="qdrant_storage_v2")
print(f"Attributes: {dir(client)}")
if hasattr(client, 'search'):
    print("Search exists")
else:
    print("Search MISSING")
