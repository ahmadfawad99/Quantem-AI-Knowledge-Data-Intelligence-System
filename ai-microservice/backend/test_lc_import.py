print("Importing langchain_openai...")
try:
    from langchain_openai import OpenAIEmbeddings
    print("Success!")
except Exception as e:
    print(f"Failed: {e}")
