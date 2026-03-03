import requests

BASE_URL = "http://127.0.0.1:8001"

def login(username, password):
    res = requests.post(f"{BASE_URL}/token", data={"username": username, "password": password})
    if res.status_code == 200:
        return res.json()["access_token"]
    return None

def test_password_update():
    print("--- Testing Password Update by Admin ---")
    admin_token = login("admin", "admin")
    if not admin_token:
        print("Admin login failed")
        return

    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # 1. Get a user ID (e.g. acme_client)
    users = requests.get(f"{BASE_URL}/admin/users", headers=headers).json()
    acme_user = next(u for u in users if u["username"] == "acme_client")
    print(f"Found user {acme_user['username']} with ID {acme_user['id']}")

    # 2. Update password to 'newpassword123'
    res = requests.put(f"{BASE_URL}/admin/users/{acme_user['id']}", 
                       json={"password": "newpassword123"},
                       headers=headers)
    print(f"Admin update password: {res.status_code}")

    # 3. Verify login with new password
    token = login("acme_client", "newpassword123")
    if token:
        print("Success: Logged in with NEW password")
    else:
        print("Failure: Could not log in with NEW password")

    # 4. Verify old password fails
    token_old = login("acme_client", "password123")
    if not token_old:
        print("Success: Old password failed as expected")
    else:
        print("Failure: Old password still works!")

if __name__ == "__main__":
    test_password_update()
