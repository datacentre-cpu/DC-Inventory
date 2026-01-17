from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, verify_jwt_in_request
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User
from functools import wraps

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

def role_required(allowed_roles):
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            current_user_id = get_jwt_identity()
            user = User.query.get(int(current_user_id))
            if not user:
                return jsonify({'msg': 'User not found'}), 404
            
            # Admin has access to everything
            if user.role == 'Admin':
                return fn(*args, **kwargs)
            
            # Check if user's role is in allowed_roles
            if isinstance(allowed_roles, list):
                if user.role in allowed_roles:
                    return fn(*args, **kwargs)
            elif user.role == allowed_roles:
                return fn(*args, **kwargs)
                
            return jsonify({'msg': 'Insufficient permissions'}), 403
        return decorator
    return wrapper

@auth_bp.route('/setup-admin', methods=['POST'])
def setup_admin():
    # Only allow if no admin exists
    if User.query.filter_by(role='Admin').first():
        return jsonify({'msg': 'Admin already exists'}), 400
        
    data = request.json
    # Default admin credentials if not provided
    username = data.get('username', 'admin')
    password = data.get('password', 'admin123')
    
    user = User(
        username=username,
        email=data.get('email', 'admin@svit.edu'), # Optional
        password_hash=generate_password_hash(password),
        visible_password=password,
        role='Admin'
    )
    db.session.add(user)
    db.session.commit()
    
    return jsonify({'msg': 'Admin created successfully', 'username': username}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    print(f"Login Attempt: {username} / {password}")
    
    user = User.query.filter_by(username=username).first()
    
    if user:
        print(f"User Found: {user.username}")
        is_valid = check_password_hash(user.password_hash, password)
        print(f"Password Valid: {is_valid}")
    else:
        print("User NOT found")
    
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({'msg': 'Bad username or password'}), 401
        
    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        'access_token': access_token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    return jsonify(user.to_dict()), 200