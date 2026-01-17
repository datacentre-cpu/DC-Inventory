from models import db, Location, Department

def get_or_create_location_hierarchy(dept_code, floor_code, room_code, room_type='Class'):
    """
    Ensures the full hierarchy exists: Department -> Floor -> Room.
    Returns the Location object for the room.
    """
    # 1. Find or Create Department
    # Note: In a strict mode, we might want to fail if Dept doesn't exist, 
    # but for import flexibility, we'll ensure it exists or error out if we can't guess the name.
    dept = Department.query.filter_by(code=dept_code).first()
    if not dept:
        # If we don't know the name, use the code as the name
        dept = Department(code=dept_code, name=dept_code)
        db.session.add(dept)
        db.session.flush() # Get ID
        
    # 2. Find or Create Room Location
    # We store the leaf node (Room) which contains the floor info
    full_path = f"{dept_code}/{floor_code}/{room_code}"
    
    location = Location.query.filter_by(full_path=full_path).first()
    if not location:
        location = Location(
            department_id=dept.id,
            floor_code=floor_code,
            room_code=room_code,
            room_type=room_type,
            full_path=full_path,
            description=f"{room_type} in {floor_code} of {dept_code}"
        )
        db.session.add(location)
        db.session.commit()
        
    return location

def parse_location_string(loc_string):
    """
    Parses "CE/GF/LAB1" into parts.
    Returns (dept, floor, room) or None.
    """
    if not loc_string:
        return None
    parts = loc_string.split('/')
    if len(parts) >= 3:
        return parts[0].strip(), parts[1].strip(), parts[2].strip()
    return None