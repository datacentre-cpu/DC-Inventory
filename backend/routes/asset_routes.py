from flask import Blueprint, jsonify, request
from models import db, Asset, Location, User
from auth import role_required
from flask_jwt_extended import get_jwt_identity
from models import AssetLog
from department_access import filter_assets_by_department, can_access_asset

asset_bp = Blueprint('assets', __name__, url_prefix='/api/assets')

@asset_bp.route('', methods=['GET'])
@role_required(['Admin', 'Staff', 'Viewer'])
def get_assets():
    # Get current user for department filtering
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    # Filter logic
    category = request.args.get('category')
    search = request.args.get('search')
    
    query = Asset.query
    if category:
        query = query.filter_by(category=category)
    if search:
        term = f'%{search}%'
        query = query.filter(
            (Asset.sku_id.ilike(term)) |
            (Asset.make.ilike(term)) |
            (Asset.model.ilike(term)) |
            (Asset.serial_number.ilike(term)) |
            (Asset.specs.ilike(term))
        )
        
    assets = query.all()
    
    # Apply department-based filtering
    filtered_assets = filter_assets_by_department(assets, user)
    
    return jsonify([a.to_dict() for a in filtered_assets]), 200

@asset_bp.route('', methods=['POST'])
@role_required(['Admin', 'Staff'])
def add_asset():
    data = request.json
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    
    try:
        # Pre-process location_id
        location_id = data.get('location_id')
        if location_id == '' or location_id == 'undefined' or location_id is None:
            location_id = None
        else:
            try:
                location_id = int(location_id)
            except (ValueError, TypeError):
                location_id = None

        # Check access to the department of the location
        if location_id:
            location = Location.query.get(location_id)
            if location and location.department:
                if not user.has_department_access(location.department.code):
                    return jsonify({'msg': 'You do not have access to this department'}), 403
        
        # Handle specs as JSON string if it's a dict
        specs = data.get('specs', {})
        if isinstance(specs, dict):
            import json
            specs = json.dumps(specs)

        asset = Asset(
            sku_id=data['sku_id'],
            category=data['category'],
            status=data.get('status', 'Working'),
            make=data.get('make'),
            model=data.get('model'),
            purchase_year=data.get('purchase_year'),
            serial_number=data.get('serial_number'),
            current_location_id=location_id,
            specs=specs
        )
        db.session.add(asset)
        db.session.commit()
        return jsonify(asset.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@asset_bp.route('/<int:id>', methods=['PUT'])
@role_required(['Admin', 'Staff'])
def update_asset(id):
    asset = Asset.query.get_or_404(id)
    data = request.json
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    
    # Check if user has access to this asset's department
    if not can_access_asset(asset, user):
        return jsonify({'msg': 'You do not have access to this asset'}), 403
    
    try:
        # Track changes for logging
        if 'location_id' in data:
            new_loc_id = data['location_id']
            if new_loc_id == '' or new_loc_id == 'undefined':
                new_loc_id = None
            elif new_loc_id:
                new_loc_id = int(new_loc_id)

            if new_loc_id != asset.current_location_id:
                # Check access to new location's department
                new_loc = Location.query.get(new_loc_id) if new_loc_id else None
                if new_loc and new_loc.department:
                    if not user.has_department_access(new_loc.department.code):
                        return jsonify({'msg': 'You do not have access to the target department'}), 403
                
                old_loc = Location.query.get(asset.current_location_id) if asset.current_location_id else None
                
                log = AssetLog(
                    asset_sku=asset.sku_id,
                    user_id=current_user_id,
                    action='TRANSFERRED',
                    old_location=old_loc.full_path if old_loc else 'Unassigned',
                    new_location=new_loc.full_path if new_loc else 'Unassigned',
                    remarks=data.get('remarks', 'Location updated via edit'),
                    details=f"Moved from {old_loc.full_path if old_loc else 'Unassigned'} to {new_loc.full_path if new_loc else 'Unassigned'}"
                )
                db.session.add(log)
                asset.current_location_id = new_loc_id

        if 'status' in data:
            asset.status = data['status']
        if 'make' in data:
            asset.make = data['make']
        if 'model' in data:
            asset.model = data['model']
        if 'serial_number' in data:
            asset.serial_number = data['serial_number']
        if 'purchase_year' in data:
            asset.purchase_year = data['purchase_year']
        if 'specs' in data:
            specs = data['specs']
            if isinstance(specs, dict):
                import json
                specs = json.dumps(specs)
            asset.specs = specs
            
        db.session.commit()
        return jsonify(asset.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@asset_bp.route('/transfer', methods=['POST'])
@role_required(['Admin', 'Staff'])
def transfer_assets():
    data = request.json
    asset_ids = data.get('asset_ids', [])
    new_location_id = data.get('location_id')
    remarks = data.get('remarks')
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)

    if not asset_ids or not new_location_id:
        return jsonify({'error': 'Asset IDs and New Location are required'}), 400

    try:
        new_loc = Location.query.get(new_location_id)
        if not new_loc:
            return jsonify({'error': 'Location not found'}), 404
        
        # Check access to target department
        if new_loc.department and not user.has_department_access(new_loc.department.code):
            return jsonify({'msg': 'You do not have access to the target department'}), 403

        success_count = 0
        for asset_id in asset_ids:
            asset = Asset.query.get(asset_id)
            if asset:
                # Check access to source asset
                if not can_access_asset(asset, user):
                    continue  # Skip assets user doesn't have access to
                
                old_loc = Location.query.get(asset.current_location_id) if asset.current_location_id else None
                
                # Create Log
                log = AssetLog(
                    asset_sku=asset.sku_id,
                    user_id=current_user_id,
                    action='TRANSFERRED',
                    old_location=old_loc.full_path if old_loc else 'Unassigned',
                    new_location=new_loc.full_path,
                    remarks=remarks,
                    details=f"Bulk transfer: {remarks}"
                )
                db.session.add(log)
                
                # Update Asset
                asset.current_location_id = new_location_id
                success_count += 1
        
        db.session.commit()
        return jsonify({'message': f'Successfully transferred {success_count} assets'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400


@asset_bp.route('/<int:id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_asset(id):
    asset = Asset.query.get_or_404(id)
    try:
        db.session.delete(asset)
        db.session.commit()
        return jsonify({'message': 'Asset deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@asset_bp.route('/<int:id>/logs', methods=['GET'])
@role_required(['Admin', 'Staff', 'Viewer'])
def get_asset_logs(id):
    asset = Asset.query.get_or_404(id)
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    # Check access to this asset
    if not can_access_asset(asset, user):
        return jsonify({'msg': 'You do not have access to this asset'}), 403
    
    # Join with User to get email if needed, or just return logs
    from models import AssetLog, User
    logs = AssetLog.query.filter_by(asset_sku=asset.sku_id).order_by(AssetLog.timestamp.desc()).all()
    return jsonify([l.to_dict() for l in logs]), 200

@asset_bp.route('/bulk-delete', methods=['POST'])
@role_required(['Admin'])
def bulk_delete_assets():
    data = request.json
    asset_ids = data.get('asset_ids', [])
    
    if not asset_ids:
        return jsonify({'error': 'No assets selected'}), 400
        
    try:
        Asset.query.filter(Asset.id.in_(asset_ids)).delete(synchronize_session=False)
        db.session.commit()
        return jsonify({'message': f'Successfully deleted {len(asset_ids)} assets'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400