from pathlib import Path

from docx import Document as DocxDocument

from langchain_core.documents import Document

from langchain_community.document_loaders import PyPDFLoader, TextLoader

from typing import List

from hashlib import sha256

from langchain_text_splitters import RecursiveCharacterTextSplitter

from self_rag.vectorstore import get_vector_store

from self_rag.config import get_settings


SUPPORTED = {'.pdf', '.docx', '.md', '.txt'}

def load_docx(path:Path)->List[Document]:
    text = []
    doc = DocxDocument(path)

    for p in doc.paragraphs:
        if p.text.strip():
            text.append(p.text)
    page_content = '\n'.join(text)
    return [Document(page_content=page_content, metadata={"source":str(path), "title":path.name})]

def load_file(path:Path)->List[Document]:
    ext = path.suffix.lower()

    if ext == ".pdf":
        docs = PyPDFLoader(str(path)).load()
    elif ext in {".md", ".txt"}:
        docs = TextLoader(str(path), encoding="utf-8").load()
    elif ext == '.docx':
        docs = load_docx(path)
    else:
        ValueError(f"Unsupported file type {ext}. use .pdf, .md, .txt, .docx")

    return docs

def _create_stable_chunk_id(path:Path, chunk:Document, position:int):

    """Stable chunking makes repeatable ingestion idempotent instead of creating duplicates vectors"""

    material = f"{path.name}|{chunk.page_content}|{position}".encode("utf-8")
    digest = sha256(material).hexdigest()[:24]
    safe_stem = "".join(c if c.isalnum() or c in "-_" else "-" for c in path.stem)[:60]

    return f"{safe_stem}-{position}-{digest}"

def ingest_file(path:Path)-> int:
    docs = load_file(path=path)
    splittter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=150,
        separators=["\n\n", "\n", ". ", " ", ""]
    )

    chunks = splittter.split_documents(docs)

    ids = []

    for i, chunk in enumerate(chunks):
        id  = _create_stable_chunk_id(path, chunk, i)
        ids.append(id)
    get_vector_store().add_documents(chunks, ids=ids)
    return len(chunks)


def ingest_directory(directory_path:Path) -> int:
    total = 0

    if not directory_path.exists():
        return 0
    else:
        for path in sorted(directory_path.iterdir()):
            if path.is_file() and path.suffix.lower() in SUPPORTED:
                total += ingest_file(path)
    return total

def get_namespace():
    s= get_settings()
    return s.pinecone_namespace
    

