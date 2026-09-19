import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

def test_openai_connection():
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
      print("[Error] OPENAI_API_KEY is not defined in the environment.")
      return

    print("[Info] Testing connection to OpenAI API...")
    try:
      client = OpenAI(api_key=api_key)
      response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": "Say 'OpenAI Connected'"}],
        max_tokens=10
      )
      result = response.choices[0].message.content.strip()
      print(f"[Success] OpenAI Response: \"{result}\"")
    except Exception as e:
      print("[Error] OpenAI Connection Failed:")
      print(f"   Error: {e}")

if __name__ == "__main__":
    test_openai_connection()
