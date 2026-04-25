import requests
import sys

BASE_URL = "http://127.0.0.1:8000/api"

def test_api():
    print("Testing Backend API...")
    
    # 1. Register
    try:
        reg_res = requests.post(f"{BASE_URL}/auth/register/", json={
            "username": "tester_unique",
            "password": "Password123!",
            "email": "tester@example.com"
        })
        print(f"Register status: {reg_res.status_code}")
        print(f"Register response: {reg_res.text}")
    except Exception as e:
        print(f"Register failed: {e}")

    # 2. Login
    try:
        login_res = requests.post(f"{BASE_URL}/auth/login/", json={
            "username": "tester_unique",
            "password": "Password123!"
        })
        print(f"Login status: {login_res.status_code}")
        if login_res.status_code == 200:
            token = login_res.json()['access']
            print("Login successful, token obtained.")
        else:
            print(f"Login failed: {login_res.text}")
            return
    except Exception as e:
        print(f"Login failed: {e}")
        return

    headers = {"Authorization": f"Bearer {token}"}

    # 3. Get Profile
    try:
        profile_res = requests.get(f"{BASE_URL}/dashboard/profile/", headers=headers)
        print(f"Get Profile status: {profile_res.status_code}")
        print(f"Profile data: {profile_res.json()}")
    except Exception as e:
        print(f"Get Profile failed: {e}")

    # 4. Update Profile
    try:
        update_res = requests.patch(f"{BASE_URL}/dashboard/profile/", headers=headers, json={
            "title": "Tester Profile",
            "bio": "Testing the Linktree clone",
            "theme": "dark"
        })
        print(f"Update Profile status: {update_res.status_code}")
        print(f"Updated Profile: {update_res.json()}")
    except Exception as e:
        print(f"Update Profile failed: {e}")

    # 5. Add Block
    try:
        block_res = requests.post(f"{BASE_URL}/dashboard/blocks/", headers=headers, json={
            "block_type": "link",
            "content": {"label": "Google", "url": "https://google.com"},
            "order": 0
        })
        print(f"Add Block status: {block_res.status_code}")
        print(f"New Block: {block_res.json()}")
    except Exception as e:
        print(f"Add Block failed: {e}")

    # 6. Verify Public Profile
    try:
        public_res = requests.get(f"{BASE_URL}/profile/tester_unique/")
        print(f"Public Profile status: {public_res.status_code}")
        print(f"Public Profile data: {public_res.json()}")
    except Exception as e:
        print(f"Public Profile failed: {e}")

if __name__ == "__main__":
    test_api()
