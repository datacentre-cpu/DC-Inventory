from functools import wraps
from flask import request, jsonify
from flask_jwt_extended import get_jwt_identity
from models import User, Asset, db

def department_access_required(allowed_actions=None):
    """
    Decorator to enforce department-based access control
    
    Args:
        allowed_actions: List of HTTP methods allowed for this endpoint
                        e.g., ['GET'] for Viewer, ['GET', 'POST', 'PUT'] for Staff
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Get current user
            current_user_id = get_jwt_identity()
            user = User.query.get(current_user_id)
            
            if not user:
                return jsonify({'msg': 'User not found'}), 404
            
            # Admin bypasses all restrictions
            if user.role == 'Admin':
                return f(*args, **kwargs)
            
            # Check if action is allowed for this role
            method = request.method
            
            # Viewer can only GET
            if user.role == 'Viewer' and method != 'GET':
                return jsonify({'msg': 'Viewers can only view data, not modify it'}), 403
            
            # Staff can GET, POST, PUT (but not DELETE)
            if user.role == 'Staff' and method not in ['GET', 'POST', 'PUT', 'PATCH']:
                return jsonify({'msg': 'Staff cannot delete data'}), 403
            
            # Get authorized departments for this user
            authorized_depts = user.get_authorized_departments()
            
            if not authorized_depts:
                return jsonify({'msg': 'No departments authorized for this user'}), 403
            
            # For asset-related endpoints, check department access
            # This will be handled in the route itself by filtering
            # We'll pass the authorized departments to the route
            request.authorized_departments = authorized_depts
            request.current_user_role = user.role
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator


def filter_assets_by_department(assets, user):
    """
    Filter assets based on user's authorized departments
    
    Args:
        assets: List of Asset objects or query
        user: User object
    
    Returns:
        Filtered list of assets
    """
    if user.role == 'Admin':
        return assets
    
    authorized_depts = user.get_authorized_departments()
    if not authorized_depts:
        return []
    
    # Filter assets by department
    filtered_assets = []
    for asset in assets:
        dept_code = asset.get_department_code()
        
        # 1. Admin sees everything
        # 2. If asset has a department, check if user is authorized for it
        # 3. If asset is unassigned:
        #    - Viewers can see them (Audit purpose)
        #    - Staff CANNOT see them (They only see their domain)
        if dept_code:
            if dept_code in authorized_depts:
                filtered_assets.append(asset)
        else:
            # Unassigned asset
            if user.role == 'Viewer':
                filtered_assets.append(asset)
    
    return filtered_assets


def can_access_asset(asset, user):
    """
    Check if user can access a specific asset
    
    Args:
        asset: Asset object
        user: User object
    
    Returns:
        Boolean
    """
    if user.role == 'Admin':
        return True
    
    dept_code = asset.get_department_code()
    if not dept_code:
        # Only Viewers (and Admins handled above) can see unassigned items
        return user.role == 'Viewer'
    
    return user.has_department_access(dept_code)