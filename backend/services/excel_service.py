import pandas as pd
from models import db, Asset, AssetLog, Department, Location
from .location_service import get_or_create_location_hierarchy, parse_location_string
from datetime import datetime
import json

# Column Mappings based on User's Demo Data
COLUMN_MAP = {
    'Computer': {
        'sheet_keywords': ['Computer', 'PC', 'Desktop'],
        'sku_id': 'Unique Number',
        'dept': 'DEPT',
        'location': 'Location',
        'purchase_year': 'P.Year',
        'specs': {
            'ip': 'IP',
            'hostname': 'Comp.Name',
            'os': 'OS',
            'cpu': 'CPU MAKE AND MODEL',
            'ram': 'RAM-1',
            'storage': 'HDD-1',
            'mac': 'MAC Address'
        }
    },
    'NetworkSwitch': {
        'sheet_keywords': ['Switch', 'Network'],
        'sku_id': 'Switch Unique Number',
        'dept': 'Dept',
        'location': 'Location',
        'purchase_year': 'YEAR OF PURCHASE',
        'make': 'MAKE and Model',
        'model': 'MAKE and Model', 
        'specs': {
            'ports': 'Port',
            'speed': '(GIGA SWITCH)\n100 Mbps OR GIGA ',
            'type': 'NETWORK SWITCH/HUB\n(MANAGE/\nUNMANAGE)'
        }
    },
    'PrinterScanner': {
        'sheet_keywords': ['Printer', 'Scanner'],
        'sku_id': 'Unique Number',
        'dept': 'Dept',
        'location': 'Location',
        'purchase_year': 'Year',
        'make': 'Make and Model',
        'model': 'Make and Model',
        'specs': {
            'type': 'Printer '
        }
    },
    'SmartBoard': {
        'sheet_keywords': ['Smart', 'Board'],
        'sku_id': 'Unique Number',
        'dept': 'DEPT',
        'location': 'Location',
        'purchase_year': 'Year',
        'make': 'Make',
        'model': 'Smart Board. Name',
        'specs': {
            'lcd': 'LCD',
            'mac': 'MAC Address',
            'ip': 'IP',
            'serial': 'Serial No.',
            'gmail': 'Gmail ID'
        }
    }
}

def import_assets_from_excel(file_path, category, user_id):
    """
    Imports assets from Excel.
    Returns (success_count, errors_list)
    """
    mapping = COLUMN_MAP.get(category)
    if not mapping:
        return 0, [f"No mapping found for category: {category}"]

    try:
        # Load Excel file to check sheet names
        with pd.ExcelFile(file_path) as xl:
            sheet_names = xl.sheet_names
            
            target_sheet = None 
            
            # Try to find a matching sheet
            keywords = mapping.get('sheet_keywords', [])
            print(f"Looking for keywords {keywords} in {sheet_names}")
            for sheet in sheet_names:
                for kw in keywords:
                    if kw.lower() in sheet.lower():
                        target_sheet = sheet
                        print(f"Found match: {sheet} (keyword: {kw})")
                        break
                if target_sheet:
                    break
            
            if not target_sheet:
                target_sheet = sheet_names[0]
                print(f"No match found, defaulting to: {target_sheet}")
                    
            print(f"Importing {category} from sheet: {target_sheet}")
            df = xl.parse(target_sheet)
        
        # Normalize columns
        df.columns = df.columns.str.strip()
        
        # Validate required columns
        required_sku_col = mapping['sku_id']
        if required_sku_col not in df.columns:
            return 0, [f"Required column '{required_sku_col}' not found in sheet '{target_sheet}'. Available columns: {df.columns.tolist()}"]
            
    except Exception as e:
        return 0, [f"Failed to read file: {str(e)}"]



    success_count = 0
    errors = []

    for index, row in df.iterrows():
        try:
            # 1. Extract Core Fields
            sku = str(row.get(mapping['sku_id'], '')).strip()
            if not sku or sku == 'nan':
                continue # Skip empty rows

            # Check if exists
            if Asset.query.filter_by(sku_id=sku).first():
                errors.append(f"Row {index+2}: SKU {sku} already exists")
                continue

            # 2. Location Handling
            dept_raw = str(row.get(mapping['dept'], '')).strip()
            loc_raw = str(row.get(mapping['location'], '')).strip()
            
            # Try to parse location string "CE/GF/LAB1"
            # If loc_raw is just "LAB1", we might need dept_raw to help, but let's assume full path for now based on requirements
            # Or construct it:
            location_id = None
            if '/' in loc_raw:
                parts = parse_location_string(loc_raw)
                if parts:
                    loc_obj = get_or_create_location_hierarchy(*parts)
                    location_id = loc_obj.id
            
            # 3. Specs Building
            specs = {}
            for key, col_name in mapping.get('specs', {}).items():
                val = row.get(col_name)
                if pd.notna(val):
                    specs[key] = str(val).strip()

            # 4. Status Logic
            status = 'Working'
            if '-OB' in dept_raw or 'Obsolete' in str(row.values):
                status = 'Obsolete'

            # 5. Create Asset
            asset = Asset(
                sku_id=sku,
                category=category,
                purchase_year=str(row.get(mapping['purchase_year'], '')).split('.')[0], # Handle 2026.0
                specs=json.dumps(specs),
                current_location_id=location_id,
                status=status
            )
            db.session.add(asset)
            
            # 6. Log it
            log = AssetLog(
                asset_sku=sku,
                user_id=user_id,
                action='IMPORT',
                new_status=status,
                details=f"Imported from {file_path}"
            )
            db.session.add(log)
            
            success_count += 1

        except Exception as e:
            errors.append(f"Row {index+2}: {str(e)}")

    db.session.commit()
    return success_count, errors

def import_departments_from_excel(file_path):
    """
    Imports departments and locations from DEPARTMENT.xlsx.
    Structure: Dept -> Floor -> Room (Office/Lab/Class/etc)
    """
    try:
        df = pd.read_excel(file_path)
    except Exception as e:
        return 0, [f"Failed to read file: {str(e)}"]

    success_count = 0
    errors = []

    # Normalize column names (strip whitespace)
    df.columns = df.columns.str.strip()
    print(f"Normalized Columns: {df.columns.tolist()}")

    if 'Department CODE' not in df.columns:
        return 0, [f"Required column 'Department CODE' not found. Available columns: {df.columns.tolist()}"]

    for index, row in df.iterrows():
        try:
            # 1. Department
            dept_name = str(row.get('Department Name', '')).strip()
            dept_code = str(row.get('Department CODE', '')).strip()
            
            if not dept_code or dept_code == 'nan':
                # print(f"Row {index+2}: Skipping due to missing Dept Code")
                continue

            dept = Department.query.filter_by(code=dept_code).first()
            if not dept:
                dept = Department(code=dept_code, name=dept_name)
                db.session.add(dept)
                db.session.flush() # Get ID
            elif dept.name != dept_name:
                dept.name = dept_name # Update name if changed
                
            # 2. Floor
            # floor_name = str(row.get('Floor Name', '')).strip() # Not stored in DB currently
            floor_code = str(row.get('Floor Code', '')).strip()

            if not floor_code or floor_code == 'nan':
                floor_code = 'GF' # Default

            # 3. Room / Unit
            room_name = None
            room_code = None
            room_type = None

            # Check each type column pair
            # Map Excel Column Prefix -> DB Room Type
            types = {
                'OFFICE': 'Office',
                'LAB': 'Lab',
                'STAFF ROOM': 'Staff Room',
                'CLASS': 'Classroom',
                'OTHERS': 'Other'
            }

            for col_prefix, type_label in types.items():
                # Columns are like 'LAB' and 'LAB CODE'
                name_val = str(row.get(col_prefix, '')).strip()
                code_val = str(row.get(f'{col_prefix} CODE', '')).strip()
                
                if name_val and name_val != 'nan':
                    room_name = name_val
                    room_code = code_val if (code_val and code_val != 'nan') else name_val
                    room_type = type_label
                    break
            
            if not room_code:
                # print(f"Row {index+2}: Skipping due to missing Room Code")
                continue

            # 4. Create/Update Location
            full_path = f"{dept_code}/{floor_code}/{room_code}"
            
            loc = Location.query.filter_by(full_path=full_path).first()
            if not loc:
                loc = Location(
                    department_id=dept.id,
                    floor_code=floor_code,
                    room_code=room_code,
                    room_type=room_type,
                    full_path=full_path,
                    description=room_name
                )
                db.session.add(loc)
            else:
                loc.description = room_name
                loc.room_type = room_type
            
            success_count += 1

        except Exception as e:
            print(f"Error on Row {index+2}: {e}")
            errors.append(f"Row {index+2}: {str(e)}")

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Commit Error: {e}")
        return success_count, [f"Database Commit Error: {str(e)}"]
        
    return success_count, errors