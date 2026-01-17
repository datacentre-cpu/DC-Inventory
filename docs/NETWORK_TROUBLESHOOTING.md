# Network Access Troubleshooting Guide
## SVIT Inventory System

---

## 🔍 Current Issue: Cannot Access from Other PCs

### Step-by-Step Diagnostic:

## 1️⃣ **Verify Server is Running**

### Check Backend (Port 5001):
```powershell
# On Server PC, open PowerShell and run:
netstat -an | findstr "5001"
```

**Expected Output:**
```
TCP    0.0.0.0:5001    0.0.0.0:0    LISTENING
```

If you see `127.0.0.1:5001` instead of `0.0.0.0:5001`, the backend is NOT listening on all interfaces.

### Check Frontend (Port 5000):
```powershell
netstat -an | findstr "5000"
```

**Expected Output:**
```
TCP    0.0.0.0:5000    0.0.0.0:0    LISTENING
```

---

## 2️⃣ **Get Server IP Address**

```powershell
ipconfig
```

**Look for:** IPv4 Address under your active network adapter (Ethernet or Wi-Fi)

**Example:** `192.168.1.10`

**Write it down:** _____________________

---

## 3️⃣ **Test from Server PC First**

### Test Backend API:
```powershell
# Open browser on SERVER PC and go to:
http://localhost:5001/api/assets
```

**Expected:** JSON response with assets data

### Test Frontend:
```powershell
# Open browser on SERVER PC and go to:
http://localhost:5000
```

**Expected:** Login page appears

---

## 4️⃣ **Configure Windows Firewall**

### Option A: Using PowerShell (RECOMMENDED)

**Run PowerShell as Administrator** and execute:

```powershell
# Allow Frontend (Port 5000)
New-NetFirewallRule -DisplayName "SVIT Inventory Frontend" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow -Profile Any

# Allow Backend (Port 5001)
New-NetFirewallRule -DisplayName "SVIT Inventory Backend" -Direction Inbound -LocalPort 5001 -Protocol TCP -Action Allow -Profile Any

# Verify rules were created
Get-NetFirewallRule -DisplayName "SVIT*"
```

### Option B: Using GUI

1. Open **Windows Defender Firewall with Advanced Security**
2. Click **Inbound Rules** → **New Rule**
3. Select **Port** → Next
4. Select **TCP** → Specific local ports: `5000`
5. Select **Allow the connection** → Next
6. Check **ALL profiles** (Domain, Private, Public) → Next
7. Name: `SVIT Inventory Frontend` → Finish
8. **Repeat for port 5001** (Backend)

### Option C: Temporarily Disable Firewall (For Testing Only)

```powershell
# Turn OFF firewall (TESTING ONLY!)
Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled False

# After testing, turn it back ON
Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled True
```

---

## 5️⃣ **Test from Client PC**

### On Client PC:

**Step 1: Ping Test**
```cmd
ping [SERVER_IP]
```
Example: `ping 192.168.1.10`

**Expected:** Replies received  
**If fails:** Network connectivity issue - check cables/Wi-Fi

**Step 2: Port Test (PowerShell)**
```powershell
Test-NetConnection -ComputerName [SERVER_IP] -Port 5000
Test-NetConnection -ComputerName [SERVER_IP] -Port 5001
```

**Expected:** TcpTestSucceeded : True  
**If fails:** Firewall is blocking - go back to Step 4

**Step 3: Browser Test**
```
http://[SERVER_IP]:5000
```
Example: `http://192.168.1.10:5000`

**Expected:** Login page appears  
**If fails:** See troubleshooting below

---

## 🔧 **Common Issues & Solutions**

### Issue 1: "This site can't be reached"

**Cause:** Firewall blocking or server not running

**Solution:**
1. Verify server is running (Step 1)
2. Check firewall rules (Step 4)
3. Restart both servers

### Issue 2: "Connection refused"

**Cause:** Server not listening on 0.0.0.0

**Solution:**
1. Stop both servers
2. Verify configurations:
   - `backend/app.py` line 59: `host='0.0.0.0'`
   - `frontend/vite.config.js` line 8: `host: '0.0.0.0'`
3. Restart servers

### Issue 3: Frontend loads but API calls fail

**Cause:** Proxy configuration pointing to localhost

**Solution:**
You need to access the frontend using the server's IP, not localhost.

**WRONG:** `http://localhost:5000` (from client PC)  
**CORRECT:** `http://192.168.1.10:5000` (from client PC)

### Issue 4: "Network Error" or CORS error

**Cause:** Backend not accessible or CORS not configured

**Solution:**
1. Test backend directly: `http://[SERVER_IP]:5001/api/assets`
2. If that works, the issue is in frontend proxy
3. Clear browser cache and try again

---

## ✅ **Verification Checklist**

Before calling for help, verify:

- [ ] Backend running and showing `0.0.0.0:5001` in netstat
- [ ] Frontend running and showing `0.0.0.0:5000` in netstat
- [ ] Server IP address identified (e.g., 192.168.1.10)
- [ ] Firewall rules created for ports 5000 and 5001
- [ ] Ping test successful from client PC
- [ ] Port test successful (5000 and 5001) from client PC
- [ ] Using server IP (not localhost) in client browser
- [ ] Both PCs on same network (same subnet)

---

## 🚨 **Quick Fix Commands**

**On Server PC (Run as Administrator):**

```powershell
# 1. Stop any existing processes on ports
Get-Process | Where-Object {$_.ProcessName -like "*python*" -or $_.ProcessName -like "*node*"} | Stop-Process -Force

# 2. Add firewall rules
New-NetFirewallRule -DisplayName "SVIT Frontend" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow -Profile Any
New-NetFirewallRule -DisplayName "SVIT Backend" -Direction Inbound -LocalPort 5001 -Protocol TCP -Action Allow -Profile Any

# 3. Verify firewall rules
Get-NetFirewallRule -DisplayName "SVIT*" | Select-Object DisplayName, Enabled, Direction

# 4. Get your IP
(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.InterfaceAlias -like "*Ethernet*" -or $_.InterfaceAlias -like "*Wi-Fi*"}).IPAddress
```

**Then restart your servers:**
```powershell
# Terminal 1
cd D:\SVIT_Inventory\backend
.\venv\Scripts\activate
python app.py

# Terminal 2
cd D:\SVIT_Inventory\frontend
npm run dev
```

---

## 📞 **Still Not Working?**

### Collect This Information:

1. **Server PC:**
   - IP Address: _____________
   - OS Version: _____________
   - Firewall Status: _____________
   - Output of `netstat -an | findstr "5000 5001"`: _____________

2. **Client PC:**
   - IP Address: _____________
   - Can ping server? (Yes/No): _____________
   - Port 5000 accessible? (Yes/No): _____________
   - Port 5001 accessible? (Yes/No): _____________
   - Browser used: _____________
   - Error message: _____________

3. **Network:**
   - Same subnet? (Yes/No): _____________
   - Router/Switch between PCs? (Yes/No): _____________
   - Company network or home network?: _____________

---

## 💡 **Advanced Troubleshooting**

### Check if ports are actually listening:

```powershell
# On Server PC
Get-NetTCPConnection -LocalPort 5000,5001 | Select-Object LocalAddress, LocalPort, State, OwningProcess
```

### Check Windows Firewall logs:

```powershell
# Enable firewall logging
Set-NetFirewallProfile -Profile Domain,Public,Private -LogFileName "%systemroot%\system32\LogFiles\Firewall\pfirewall.log" -LogAllowed True -LogBlocked True

# View recent blocks
Get-Content "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log" -Tail 50
```

### Test with curl (if available):

```powershell
# From Client PC
curl http://[SERVER_IP]:5001/api/assets
curl http://[SERVER_IP]:5000
```

---

**Contact DATACENTRE if issue persists after following all steps.**