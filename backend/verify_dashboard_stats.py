import requests

BASE_URL = "http://127.0.0.1:8001"

def login(username, password):
    res = requests.post(f"{BASE_URL}/token", data={"username": username, "password": password})
    if res.status_code == 200:
        return res.json()["access_token"]
    return None

def test_dashboard_stats():
    print("--- Testing Dashboard Stats ---")
    
    test_cases = [
        ("admin", "admin", 4),
        ("acme_client", "password123", 2),
        ("stark_owner", "owner123", 1)
    ]

    for user, pw, expected_projects in test_cases:
        token = login(user, pw)
        if not token:
            print(f"FAILED to login as {user}")
            continue
            
        res = requests.get(f"{BASE_URL}/dashboard/stats", headers={"Authorization": f"Bearer {token}"})
        if res.status_code == 200:
            data = res.json()
            print(f"User: {user} | Projects: {data['active_projects']} | Value: {data['total_value']} | Team: {data['team_size']}")
            if data['active_projects'] == expected_projects:
                print(f"SUCCESS: {user} stats correct")
            else:
                print(f"FAILURE: {user} stats incorrect")
        else:
            print(f"FAILED to get stats for {user}: {res.status_code}")

if __name__ == "__main__":
    test_dashboard_stats()
