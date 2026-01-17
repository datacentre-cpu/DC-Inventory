from models import db, Asset, AssetLog
from datetime import datetime

def generate_sku(category, year, sequence):
    # SVIT/CPU/2026/001
    type_map = {
        'Computer': 'CPU',
        'NetworkSwitch': 'NET',
        'PrinterScanner': 'PRT',
        'SmartBoard': 'SMB'
    }
    type_code = type_map.get(category, 'GEN')
    return f"SVIT/{type_code}/{year}/{str(sequence).zfill(3)}"

def create_asset(data, user_id):
    # Logic to create asset manually
    # ... (Implementation for manual add)
    pass