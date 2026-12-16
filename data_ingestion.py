from self_rag.ingestion import ingest_directory, SUPPORTED
from pathlib import Path
from self_rag.config import get_settings

DOCUMENT_DIR = Path(__file__).resolve().parent / "documents"

def main():

    s = get_settings()

    files = []

    print(f'Ingesting {str(DOCUMENT_DIR)}')


    if DOCUMENT_DIR.exists():
        for doc in sorted(DOCUMENT_DIR.iterdir()):
            if doc.is_file() and doc.suffix.lower() in SUPPORTED:
                files.append(doc.name.lower())
                print("File found to be ingested", doc.name.lower())

    print(f'Ingesting {len(files)} files')

    total_chunks = ingest_directory(DOCUMENT_DIR)

    print(f'Total chunks ingested', total_chunks)
    print(f'Ingested index', s.pinecone_index_name)
    print(f'Namespace used', s.pinecone_namespace)

if __name__ == "__main__":
    main()