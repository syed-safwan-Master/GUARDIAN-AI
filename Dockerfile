# Use the official lightweight Python image
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the code
COPY . .

# Cloud Run expects the app to listen on the port defined by the PORT env var
# We use 8080 as the default
CMD ["uvicorn", "src.api.main:app", "--host", "0.0.0.0", "--port", "8080"]