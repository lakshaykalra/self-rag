from pydantic_settings import BaseSettings, SettingsConfigDict

from functools import lru_cache

from pathlib import Path

import boto3

ROOT = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
     # OpenAI
    openai_api_key: str
    openai_model: str = "gpt-5-mini"
    embedding_model: str = "text-embedding-3-large"
    embedding_dimension: int = 3072

    # Pinecone
    pinecone_api_key: str
    pinecone_index_name: str = "cloudops-sentinel-openai-self-rag"
    pinecone_namespace: str = "incident-runbooks"
    pinecone_cloud: str = "aws"
    pinecone_region: str = "us-east-1"

    # Internet search
    tavily_api_key: str = ""

    # Self-RAG
    top_k: int = 5
    max_support_retries: int = 2
    max_retrieval_rewrites: int = 2
    max_web_rewrites: int = 2

    database_path: str = "data/audit.db"

    # AWS 

    ACCESS_KEY_ID: str
    SECRET_ACCESS_KEY: str
    AWS_REGION: str = "us-east-1"

    TOPIC_GUARDRAIL_ID:str
    CONTENT_GUARDRAIL_ID:str


    model_config = SettingsConfigDict(
        env_file=ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )
    @property
    def database_file(self) -> Path:
        p = Path(self.database_path)
        return p if p.is_absolute() else ROOT / p

    def aws_client(self, service_name: str):
        return boto3.client(service_name=service_name, region_name=self.AWS_REGION, aws_access_key_id=self.ACCESS_KEY_ID, aws_secret_access_key=self.SECRET_ACCESS_KEY)

@lru_cache
def get_settings():
    return Settings()