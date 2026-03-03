import requests

BASE_URL = "http://127.0.0.1:8001"

def login(username, password):
    res = requests.post(f"{BASE_URL}/token", data={"username": username, "password": password})
    if res.status_code == 200:
        data = res.json()
        token = data["access_token"]
        # Quick decode for debug
        import base64, json
        payload = json.loads(base64.b64decode(token.split('.')[1] + '==').decode('utf-8'))
        print(f"Logged in as {username}, role: {payload.get('role')}")
        return token
    else:
        print(f"Login failed for {username}: {res.status_code}")
        return None

def test_permissions():
    print("--- Testing Project Owner Permissions ---")
    owner_token = login("owner_user", "password123")
    if owner_token:
        headers = {"Authorization": f"Bearer {owner_token}"}
        
        # 1. Get projects
        projects = requests.get(f"{BASE_URL}/projects", headers=headers).json()
        p_ids = [p["id"] for p in projects]
        print(f"Owner see {len(projects)} projects: {p_ids}")
        p1_id = projects[0]["id"]
        
        # 2. Update financial (Total Forecast)
        res = requests.put(f"{BASE_URL}/admin/projects/{p1_id}", 
                           json={"name": "London Office Fit-out", "stage": "Construction", "total_forecast": 3000000, "approved_budget": 2500000, "spend_to_date": 1850000, "total_contingency": 150000, "contingency_remaining": 85000}, 
                           headers=headers)
        print(f"Owner update financial: {res.status_code}")
        if res.status_code != 200:
            print(f"  Error Detail: {res.text}")

    print("\n--- Testing Project Assistant Permissions ---")
    assistant_token = login("assistant_user", "password123")
    if assistant_token:
        headers = {"Authorization": f"Bearer {assistant_token}"}
        
        # 1. Get projects
        projects = requests.get(f"{BASE_URL}/projects", headers=headers).json()
        p_ids = [p["id"] for p in projects]
        print(f"Assistant see {len(projects)} projects: {p_ids}")
        p1_id = projects[0]["id"]
        
        # 2. Update financial (Total Forecast) - SHOULD FAIL
        res = requests.put(f"{BASE_URL}/admin/projects/{p1_id}", 
                           json={"name": "London Office Fit-out", "stage": "Construction", "total_forecast": 4000000, "approved_budget": 2500000, "spend_to_date": 1850000, "total_contingency": 150000, "contingency_remaining": 85000}, 
                           headers=headers)
        print(f"Assistant update financial: {res.status_code}")
        if res.status_code == 200:
             print("  WARNING: Should have failed!")
        
        # 3. Add contact - SHOULD SUCCEED
        res = requests.post(f"{BASE_URL}/owner/projects/{p1_id}/contacts", 
                            json={"name": "Test Contact", "role": "Assistant", "email": "test@test.com", "phone": "123"},
                            headers=headers)
        print(f"Assistant add contact: {res.status_code}")
        if res.status_code != 200:
            print(f"  Error Detail: {res.text}")

if __name__ == "__main__":
    test_permissions()
