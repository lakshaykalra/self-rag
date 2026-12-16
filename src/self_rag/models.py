from pydantic import BaseModel, Field
from typing import List

class ChatRequest(BaseModel):
    question:str= Field(..., min_length=2, max_length=2000)
    thread_id: str = Field(..., min_length=2, max_length=200)

class ChatResponse(BaseModel):
    answer:str
    context: str
    tries: int
    is_use_result: str
    reason: str
    is_retrieval_required: bool
    sup_result: str
    evidences: list[str]
    is_topic_violation: bool
    is_content_violation: bool