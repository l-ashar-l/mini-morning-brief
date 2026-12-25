FROM python:3.13-slim
WORKDIR /importer
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY brief_importer ./brief_importer
ENTRYPOINT ["python", "-m", "brief_importer"]
