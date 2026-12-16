from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from self_rag.self_rag import run_self_rag
from self_rag.models import ChatRequest,ChatResponse

app = FastAPI()
BASE_DIR = Path(__file__).resolve().parent
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")

@app.get("/")
def base_route():
    return FileResponse(BASE_DIR / "templates" / "index.html")

@app.post("/api/chat", response_model=ChatResponse)
async def chat(payload:ChatRequest):
    try:
        result = await run_in_threadpool(run_self_rag, payload.question.strip(), payload.thread_id.strip())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", port=8080, host="0.0.0.0", reload=True)
