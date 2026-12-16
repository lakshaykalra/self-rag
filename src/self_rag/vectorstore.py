from pinecone import Pinecone, ServerlessSpec
from langchain_openai import OpenAIEmbeddings
from langchain_pinecone import PineconeVectorStore
from self_rag.config import get_settings

def get_embeddings():
    s= get_settings()

    return OpenAIEmbeddings(
        model=s.embedding_model,
        dimensions=s.embedding_dimension,
        api_key=s.openai_api_key
    )

def get_pinecone_client():
    s= get_settings()
    return Pinecone(api_key=s.pinecone_api_key)

def ensure_index():
    s= get_settings()
    pc = get_pinecone_client()
    existing_indexes = {index.name for index in pc.list_indexes()}

    index = s.pinecone_index_name

    if index not in existing_indexes:
        pc.create_index(
            name=index,
            dimension=s.embedding_dimension,
            metric="cosine",
            spec=ServerlessSpec(cloud=s.pinecone_cloud, region=s.pinecone_region)
        )
    else:
        desc = pc.describe_index(index)
        existing_dimension = getattr(desc, "dimension", None)
        if existing_dimension is None and isinstance(desc, dict):
            existing_dimension = desc.get("dimension")
        if existing_dimension and int(existing_dimension) != s.embedding_dimension:
            raise RuntimeError("Existing index dimension is not matching with the embedding dimension")
    return pc.Index(index)

def get_vector_store():
    s=get_settings()
    index = ensure_index()
    return PineconeVectorStore(
        embedding=get_embeddings(),
        index=index,
        namespace=s.pinecone_namespace
    )

def get_retriever():
    s= get_settings()
    return get_vector_store().as_retriever(search_kwargs={"k":s.top_k})