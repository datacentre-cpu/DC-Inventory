from flask import Blueprint, request, jsonify
from models import db, Asset, MaintenanceLog
from auth import role_required
from datetime import datetime
import json

maintenance_bp = Blueprint('maintenance_bp', __name__, url_prefix='/api/maintenance')

@maintenance_bp.route('', methods=['POST'])
@role_required(['Admin', 'Staff'])
def add_maintenance_log():
    data = request.json
    asset_id = data.get('asset_id')
    maintenance_type = data.get('maintenance_type')
    description = data.get('description')
    cost = data.get('cost', 0.0)
    vendor = data.get('vendor')
    performed_by = data.get('performed_by', 'Unknown')
    
    asset = Asset.query.get_or_404(asset_id)
    
    # Create Log
    log = MaintenanceLog(
        asset_id=asset_id,
        maintenance_type=maintenance_type,
        description=description,
        cost=cost,
        vendor=vendor,
        performed_by=performed_by
    )
    
    # Handle Status Update
    if maintenance_type == 'Repair':
        asset.status = 'In Repair'
    elif maintenance_type == 'Repair Completed':
        asset.status = 'Working'
    elif maintenance_type == 'Routine Check':
        # Optional: Set to Working if check passed? 
        pass
        
    # Handle Upgrade (Specs Update)
    if maintenance_type == 'Upgrade' and 'new_specs' in data:
        # Update specs
        current_specs = json.loads(asset.specs) if asset.specs else {}
        current_specs.update(data['new_specs'])
        asset.specs = json.dumps(current_specs)
        
    db.session.add(log)
    db.session.commit()
    
    return jsonify(log.to_dict()), 201

@maintenance_bp.route('/asset/<int:asset_id>', methods=['GET'])
@role_required(['Admin', 'Staff', 'Viewer'])
def get_asset_maintenance(asset_id):
    logs = MaintenanceLog.query.filter_by(asset_id=asset_id).order_by(MaintenanceLog.date.desc()).all()
    return jsonify([l.to_dict() for l in logs])