# Network Configuration Guide
## SVIT Inventory Management System

---

## 🌐 Network Access Setup

### Current Configuration:
- ✅ Backend: Listening on `0.0.0.0:5001` (All network interfaces)
- ✅ Frontend: Listening on `0.0.0.0:5000` (All network interfaces)
- ✅ CORS: Enabled for cross-origin requests

---

## 📡 Server PC Setup (Hosting the Application)

### Step 1: Find Your IP Address

**Option A - Using Command Prompt:**
```cmd
ipconfig
```

**Option B - Using PowerShell:**
```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.InterfaceAlias -like "*Ethernet*" -or $_.InterfaceAlias -like "*Wi-Fi*"}
```

**Look for:** IPv4 Address (e.g., `192.168.1.10`)

### Step 2: Configure Windows Firewall

**Method 1 - Using GUI:**
1. Open **Windows Defender Firewall**
2. Click **Advanced Settings**
3. Click **Inbound Rules** → **New Rule**
4. Select **Port** → Next
5. Select **TCP** → Specific local ports: `5000, 5001`
6. Select **Allow the connection**
7. Check all profiles (Domain, Private, Public)
8. Name: `SVIT Inventory System`

**Method 2 - Using PowerShell (Run as Administrator):**
```powershell
# Allow Frontend (Port 5000)
New-NetFirewallRule -DisplayName "SVIT Inventory Frontend" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow

# Allow Backend (Port 5001)
New-NetFirewallRule -DisplayName "SVIT Inventory Backend" -Direction Inbound -LocalPort 5001 -Protocol TCP -Action Allow
```

### Step 3: Verify Server is Running

**Check if ports are listening:**
```powershell
netstat -an | findstr "5000 5001"
```

**Expected Output:**
```
TCP    0.0.0.0:5000    0.0.0.0:0    LISTENING
TCP    0.0.0.0:5001    0.0.0.0:0    LISTENING
```

---

## 💻 Client PC Setup (Accessing the Application)

### Step 1: Get Server IP Address
Ask the server PC administrator for the IP address (e.g., `192.168.1.10`)

### Step 2: Test Network Connectivity

**Ping the server:**
```cmd
ping 192.168.1.10
```

**Expected Output:**
```
Reply from 192.168.1.10: bytes=32 time<1ms TTL=128
```

### Step 3: Access the Application

**Open your web browser and navigate to:**
```
http://192.168.1.10:5000
```

**Replace `192.168.1.10` with your actual server IP**

---

## 🔧 Troubleshooting

### Issue: Cannot access from client PC

**Checklist:**
1. ✅ Both PCs on same network?
2. ✅ Firewall rules created?
3. ✅ Server application running?
4. ✅ Correct IP address used?

**Test Steps:**

**1. Ping Test:**
```cmd
ping [SERVER_IP]
```
If fails → Network connectivity issue

**2. Port Test:**
```powershell
Test-NetConnection -ComputerName [SERVER_IP] -Port 5000
Test-NetConnection -ComputerName [SERVER_IP] -Port 5001
```
If fails → Firewall blocking

**3. Browser Test:**
```
http://[SERVER_IP]:5000
```
If fails → Application not running

### Issue: "Connection Refused" Error

**Solution:**
1. Verify backend is running: `http://localhost:5001/api/health`
2. Check firewall: Temporarily disable to test
3. Restart both servers

### Issue: "CORS Error" in Browser Console

**Solution:**
Already configured! If you see this:
1. Check backend is running on port 5001
2. Verify CORS is enabled in `app.py`
3. Clear browser cache

---

## 📊 Network Architecture

```
┌─────────────────────────────────────────┐
│         Local Network (LAN)             │
│         192.168.1.x                     │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────┐    ┌──────────────┐  │
│  │  Server PC   │    │  Client PC   │  │
│  │              │    │              │  │
│  │ Frontend:    │◄───┤ Browser:     │  │
│  │ Port 5000    │    │ 192.168.1.10 │  │
│  │              │    │ :5000        │  │
│  │ Backend:     │    │              │  │
│  │ Port 5001    │    │              │  │
│  └──────────────┘    └──────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🔐 Security Considerations

### For Production Deployment:

1. **Change Default Passwords:**
   - Admin: `admin/admin123` → Strong password
   - User: `user/user123` → Strong password

2. **Enable HTTPS:**
   - Use SSL certificates
   - Configure reverse proxy (nginx/Apache)

3. **Restrict Network Access:**
   - Use firewall rules to allow only specific IPs
   - Implement VPN for remote access

4. **Database Security:**
   - Regular backups
   - Encrypt sensitive data
   - Use environment variables for secrets

---

## 📝 Quick Reference

### Server PC:
```bash
# Start Backend
cd D:\SVIT_Inventory
start_backend.bat

# Start Frontend
cd D:\SVIT_Inventory
start_frontend.bat
```

### Client PC:
```
URL: http://[SERVER_IP]:5000
Default Login: admin / admin123
```

### Network Ports:
- **5000**: Frontend (Vite Dev Server)
- **5001**: Backend (Flask API)

---

## ✅ Verification Checklist

Before allowing client access:

- [ ] Server IP address identified
- [ ] Firewall rules created (ports 5000, 5001)
- [ ] Backend running on port 5001
- [ ] Frontend running on port 5000
- [ ] Ping test successful from client
- [ ] Port test successful (5000, 5001)
- [ ] Browser access successful
- [ ] Login working correctly

---

**For Support:** Contact DATACENTRE - Gaurang Patel / Brijesh Pandya