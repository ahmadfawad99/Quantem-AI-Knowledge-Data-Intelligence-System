import urllib.request
import urllib.parse
import json

def test_api():
    base_url = "http://127.0.0.1:8001"
    
    # 1. Login
    login_url = f"{base_url}/token"
    data = urllib.parse.urlencode({"username": "admin", "password": "admin"}).encode()
    req = urllib.request.Request(login_url, data=data)
    
    try:
        with urllib.request.urlopen(req) as response:
            res_data = json.load(response)
            token = res_data["access_token"]
            print("Login successful")

        # 2. Fetch Projects
        projects_url = f"{base_url}/projects"
        req = urllib.request.Request(projects_url)
        req.add_header("Authorization", f"Bearer {token}")
        
        with urllib.request.urlopen(req) as response:
            projects = json.load(response)
            print(f"Fetch projects successful. Found {len(projects)} projects.")
            for p in projects:
                print(f"- {p['name']} (Client: {p['client_name']})")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_api()
