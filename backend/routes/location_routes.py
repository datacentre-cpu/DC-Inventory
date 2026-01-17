from flask import Blueprint, jsonify, request
from models import db, Location, Department, User
from auth import role_required
from flask_jwt_extended import get_jwt_identity

location_bp = Blueprint('locations', __name__, url_prefix='/api/locations')


@location_bp.route('', methods=['GET'])
def get_locations():
    # Get current user for department filtering
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id) if current_user_id else None
    except:
        user = None
    
    # Return tree structure
    depts = Department.query.all()
    tree = []
    
    for d in depts:
        # Filter departments based on user's authorized departments
        if user and user.role != 'Admin':
            authorized_depts = user.get_authorized_departments()
            if authorized_depts and d.code not in authorized_depts:
                continue  # Skip departments user doesn't have access to
        
        dept_node = {
            'id': d.id, 
            'name': d.name, 
            'code': d.code, 
            'type': 'dept',
            'children': []
        }
        # Group by floor
        floors = {}
        for loc in d.locations:
            if loc.floor_code not in floors:
                floors[loc.floor_code] = []
            floors[loc.floor_code].append({
                'id': loc.id,
                'name': loc.room_code,
                'type': loc.room_type,
                'description': loc.description
            })
        
        for f_code, rooms in floors.items():
            dept_node['children'].append({
                'id': f"{d.id}_{f_code}", # Synthetic ID
                'name': f_code,
                'type': 'floor',
                'dept_id': d.id,
                'children': rooms
            })
        tree.append(dept_node)
    return jsonify(tree), 200

@location_bp.route('/departments', methods=['GET'])
def get_departments():
    """Get all departments for multi-select dropdown"""
    depts = Department.query.all()
    return jsonify([d.to_dict() for d in depts]), 200

@location_bp.route('/departments', methods=['POST'])
@role_required(['Admin'])
def add_department():
    """Add a new department independently"""
    data = request.json
    try:
        if not data.get('dept_code') or not data.get('dept_name'):
            return jsonify({'error': 'Department Code and Name are required'}), 400
            
        if Department.query.filter_by(code=data['dept_code']).first():
            return jsonify({'error': f"Department with code '{data['dept_code']}' already exists"}), 400
            
        dept = Department(code=data['dept_code'], name=data['dept_name'])
        db.session.add(dept)
        db.session.commit()
        return jsonify(dept.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@location_bp.route('', methods=['POST'])
@role_required(['Admin'])
def add_location():
    data = request.json
    try:
        # Check if dept exists
        dept = Department.query.filter_by(code=data['dept_code']).first()
        if not dept:
            dept = Department(code=data['dept_code'], name=data.get('dept_name', data['dept_code']))
            db.session.add(dept)
            db.session.flush()
            
        full_path = f"{data['dept_code']}/{data['floor_code']}/{data['room_code']}"
        if Location.query.filter_by(full_path=full_path).first():
            return jsonify({'error': 'Location already exists'}), 400
            
        loc = Location(
            department_id=dept.id,
            floor_code=data['floor_code'],
            room_code=data['room_code'],
            room_type=data.get('room_type', 'Class'),
            full_path=full_path,
            description=data.get('description', '')
        )
        db.session.add(loc)
        db.session.commit()
        return jsonify(loc.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@location_bp.route('/<int:id>', methods=['PUT'])
@role_required(['Admin'])
def update_location(id):
    loc = Location.query.get_or_404(id)
    data = request.json
    try:
        loc.room_type = data.get('room_type', loc.room_type)
        loc.description = data.get('description', loc.description)
        loc.room_code = data.get('room_code', loc.room_code)
        
        # Reconstruct full path if codes change (complex, but let's support room_code change)
        dept = Department.query.get(loc.department_id)
        loc.full_path = f"{dept.code}/{loc.floor_code}/{loc.room_code}"
        
        db.session.commit()
        return jsonify(loc.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@location_bp.route('/<int:id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_location(id):
    loc = Location.query.get_or_404(id)
    try:
        db.session.delete(loc)
        db.session.commit()
        return jsonify({'message': 'Location deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# --- Department Routes ---

@location_bp.route('/departments/<int:id>', methods=['PUT'])
@role_required(['Admin'])
def update_department(id):
    dept = Department.query.get_or_404(id)
    data = request.json
    try:
        dept.name = data.get('dept_name', dept.name)
        # Updating code is risky as it affects all full_paths, but let's allow name
        # If code update is needed, we must update all children's full_path
        if 'dept_code' in data and data['dept_code'] != dept.code:
            old_code = dept.code
            new_code = data['dept_code']
            dept.code = new_code
            # Update all children full_paths
            for loc in dept.locations:
                loc.full_path = loc.full_path.replace(f"{old_code}/", f"{new_code}/", 1)
        
        db.session.commit()
        return jsonify({'message': 'Department updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@location_bp.route('/departments/<int:id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_department(id):
    dept = Department.query.get_or_404(id)
    try:
        # Cascade delete is handled by DB usually, but let's be explicit if needed
        # SQLAlchemy cascade='all, delete-orphan' on relationship should handle it
        db.session.delete(dept)
        db.session.commit()
        return jsonify({'message': 'Department deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# --- Floor Routes ---

@location_bp.route('/floors', methods=['PUT'])
@role_required(['Admin'])
def update_floor():
    data = request.json
    dept_id = data.get('dept_id')
    old_code = data.get('old_floor_code')
    new_code = data.get('new_floor_code')
    
    if not all([dept_id, old_code, new_code]):
        return jsonify({'error': 'Missing required fields'}), 400
        
    try:
        locs = Location.query.filter_by(department_id=dept_id, floor_code=old_code).all()
        for loc in locs:
            loc.floor_code = new_code
            # Update full path: DEPT/FLOOR/ROOM
            parts = loc.full_path.split('/')
            if len(parts) >= 3:
                parts[1] = new_code
                loc.full_path = "/".join(parts)
                
        db.session.commit()
        return jsonify({'message': 'Floor updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@location_bp.route('/floors', methods=['DELETE'])
@role_required(['Admin'])
def delete_floor():
    data = request.json
    dept_id = data.get('dept_id')
    floor_code = data.get('floor_code')
    
    if not all([dept_id, floor_code]):
        return jsonify({'error': 'Missing required fields'}), 400
        
    try:
        Location.query.filter_by(department_id=dept_id, floor_code=floor_code).delete()
        db.session.commit()
        return jsonify({'message': 'Floor deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400