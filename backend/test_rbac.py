import requests
import json

BASE_URL = "http://127.0.0.1:8001"

def login(username, password):
    data = {"username": username, "password": password}
    response = requests.post(f"{BASE_URL}/token", data=data)
    if response.status_code == 200:
        return response.json()["access_token"]
    print(f"Failed to login as {username}")
    return None

def test_rbac():
    print("--- Testing RBAC Implementation ---")
    
    # Assuming 'admin' is Quantem_Admin, 'manager1' is Company_Owner, 'client1' is Client_User
    # You might need to change these credentials if they don't match your seed data
    admin_token = login("admin", "admin123")
    
    # If the user 'sarah' exists as a manager from earlier workflows
    manager_token = login("sarah", "password")  # Adjust if needed
    
    # If the user 'john' exists as a client from earlier workflows
    client_token = login("john", "password") # Adjust if needed

    if not admin_token:
        print("Admin login failed. Please ensure 'admin'/'admin123' exists in the database.")
        return

    # 1. Admin Test: Should see all projects
    print("\n[Admin Test] Fetching all projects...")
    res = requests.get(f"{BASE_URL}/projects", headers={"Authorization": f"Bearer {admin_token}"})
    if res.status_code == 200:
        projects = res.json()
        print(f"Success! Admin sees {len(projects)} projects.")
        if projects:
            test_project_id = projects[0]['id']
    else:
        print(f"Error: Admin fetch failed: {res.status_code}")
        return

    if not manager_token or not client_token:
        print("\nTest users 'sarah' and 'john' don't exist yet or logins failed.")
        print("Creating mock manager and client users for RBAC testing...")
        
        # Admin creates test manager (Company_Owner/Manager)
        manager_data = {
            "username": "test_manager", "role": "Company_Owner", "first_name": "Test", "last_name": "Manager", "password": "managerpass"
        }
        requests.post(f"{BASE_URL}/admin/users", json=manager_data, headers={"Authorization": f"Bearer {admin_token}"})
        manager_token = login("test_manager", "managerpass")
        
        # Admin assigns manager to project 1
        requests.put(f"{BASE_URL}/admin/projects/{test_project_id}", json={"user_ids": [2]}, headers={"Authorization": f"Bearer {admin_token}"}) # Assuming ID 2 is manager, lazy approach, let's fix
        
        # Fetch users to dynamically get IDs
        users_res = requests.get(f"{BASE_URL}/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
        users = users_res.json()
        mgr_id = next((u['id'] for u in users if u['username'] == 'test_manager'), None)
        
        if mgr_id:
            print(f"Assigning test_manager (ID {mgr_id}) to project {test_project_id}")
            requests.put(f"{BASE_URL}/admin/projects/{test_project_id}", json={"user_ids": [mgr_id]}, headers={"Authorization": f"Bearer {admin_token}"})
            
    if manager_token:
        print("\n[Manager Test] Fetching projects...")
        res = requests.get(f"{BASE_URL}/projects", headers={"Authorization": f"Bearer {manager_token}"})
        if res.status_code == 200:
            assigned_projs = res.json()
            print(f"Success! Manager sees {len(assigned_projs)} assigned projects.")
            
            # Try to fetch users (Should work, read-only)
            print("[Manager Test] Fetching users...")
            res_users = requests.get(f"{BASE_URL}/admin/users", headers={"Authorization": f"Bearer {manager_token}"})
            print(f"Fetch users: {res_users.status_code} (Expect 200)")
            
            # Try to edit unassigned project
            unassigned_id = 2 if test_project_id != 2 else 1
            print(f"[Manager Test] Attempting to update unassigned project {unassigned_id}...")
            update_res = requests.put(f"{BASE_URL}/admin/projects/{unassigned_id}", json={"stage": "Design"}, headers={"Authorization": f"Bearer {manager_token}"})
            print(f"Update unassigned project: {update_res.status_code} (Expect 403 or 404)")

    if client_token:
        print("\n[Client Test] Editing projects (Should be blocked)...")
        res = requests.put(f"{BASE_URL}/admin/projects/{test_project_id}", json={"stage": "Construction"}, headers={"Authorization": f"Bearer {client_token}"})
        print(f"Client edit attempt: {res.status_code} (Expect 403)")
        
        print("[Client Test] Fetching users (Should be blocked)...")
        res_users = requests.get(f"{BASE_URL}/admin/users", headers={"Authorization": f"Bearer {client_token}"})
        print(f"Client fetch users: {res_users.status_code} (Expect 403)")

if __name__ == "__main__":
    test_rbac()
