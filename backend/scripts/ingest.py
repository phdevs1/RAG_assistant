"""Carga los PDFs de contratos, los divide en chunks y crea la base Chroma.

Uso:  python -m scripts.ingest
"""

from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import get_settings


def main() -> None:
    s = get_settings()
    documentos = PyPDFDirectoryLoader(str(s.contracts_path)).load()
    print(f"Se cargaron {len(documentos)} documentos desde {s.contracts_path}.")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=s.chunk_size, chunk_overlap=s.chunk_overlap
    )
    chunks = splitter.split_documents(documentos)
    print(f"Se crearon {len(chunks)} chunks de texto.")

    Chroma.from_documents(
        chunks,
        embedding=OpenAIEmbeddings(model=s.embedding_model, api_key=s.openai_api_key),
        persist_directory=str(s.chroma_db_path),
    )
    print(f"Base vectorial guardada en {s.chroma_db_path}.")


if __name__ == "__main__":
    main()
