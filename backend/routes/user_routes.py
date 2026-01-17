from flask import Blueprint, jsonify, request
from models import db, User
from auth import role_required
from werkzeug.security import generate_password_hash

user_bp = Blueprint('users', __name__, url_prefix='/api/users')

@user_bp.route('', methods=['GET'])
@role_required(['Admin'])
def get_users():
    users = User.query.all()
    return jsonify([u.to_dict() for u in users]), 200

@user_bp.route('', methods=['POST'])
@role_required(['Admin'])
def add_user():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    email = data.get('email')
    if not email:
        email = None
        
    role = data.get('role', 'Viewer')
    authorized_departments = data.get('authorized_departments', [])
    
    dept_code = data.get('dept_code')
    if not dept_code and authorized_departments:
        # Fallback: Use first authorized department as primary dept_code
        dept_code = authorized_departments[0]
    if not dept_code:
        dept_code = None

    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({'error': 'Username already exists'}), 400
        
    if email and User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already exists'}), 400

    # Convert authorized_departments list to JSON string
    import json
    try:
        authorized_depts_json = json.dumps(authorized_departments) if authorized_departments else None
    except:
        authorized_depts_json = None

    new_user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password),
        visible_password=password,
        role=role,
        dept_code=dept_code,
        authorized_departments=authorized_depts_json
    )
    
    try:
        db.session.add(new_user)
        db.session.commit()
        return jsonify(new_user.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@user_bp.route('/<int:id>', methods=['PUT'])
@role_required(['Admin'])
def update_user(id):
    user = User.query.get_or_404(id)
    data = request.json
    
    if 'username' in data:
        new_username = data['username']
        if new_username != user.username and User.query.filter_by(username=new_username).first():
             return jsonify({'error': 'Username already exists'}), 400
        user.username = new_username
    
    if 'email' in data:
        email = data['email']
        if email and email != user.email and User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400
        user.email = email if email else None
        
    if 'role' in data:
        user.role = data['role']
        
    if 'dept_code' in data:
        dept_code = data['dept_code']
        user.dept_code = dept_code if dept_code else None
        
    if 'authorized_departments' in data:
        import json
        authorized_depts = data['authorized_departments']
        user.authorized_departments = json.dumps(authorized_depts) if authorized_depts else None
    if 'password' in data and data['password']:
        user.password_hash = generate_password_hash(data['password'])
        user.visible_password = data['password']
        
    try:
        db.session.commit()
        return jsonify(user.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@user_bp.route('/<int:id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_user(id):
    user = User.query.get_or_404(id)
    
    # Prevent deleting the last Admin or self (optional but good practice)
    # For now, just basic delete
    
    try:
        db.session.delete(user)
        db.session.commit()
        return jsonify({'message': 'User deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400