from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np

class SearchEngine:
  def __init__(self):
    self.vectorizer = TfidfVectorizer(stop_words=None) # Keep stop words for bilingual support (Malayalam/English)
    self.documents = []
    self.doc_vectors = None

  def index_documents(self, docs):
    """
    docs is a list of dicts. We index on 'crop' + ' ' + 'problem' + ' ' + 'solution' + ' ' + 'prevention'
    """
    self.documents = docs
    if not docs:
      self.doc_vectors = None
      return

    corpus = []
    for doc in docs:
      # Combine fields for rich RAG matching
      text = f"{doc.get('crop', '')} {doc.get('problem', '')} {doc.get('solution', '')} {doc.get('prevention', '')} {doc.get('category', '')}"
      corpus.append(text)

    self.doc_vectors = self.vectorizer.fit_transform(corpus)

  def search(self, query_text, top_k=2):
    if not self.documents or self.doc_vectors is None:
      return []

    query_vector = self.vectorizer.transform([query_text])
    
    # Compute cosine similarity
    # Cosine Similarity = (A . B) / (||A|| ||B||)
    similarities = np.dot(self.doc_vectors, query_vector.T).toarray().flatten()
    
    # Sort in descending order
    sorted_indices = np.argsort(similarities)[::-1]
    
    results = []
    for idx in sorted_indices[:top_k]:
      score = float(similarities[idx])
      # Only return matches with some similarity
      if score > 0.05:
        results.append({
          "document": self.documents[idx],
          "score": score
        })
        
    return results

search_engine = SearchEngine()
