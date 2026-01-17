from flask import Blueprint, jsonify, send_file
from models import db, Asset, MaintenanceLog, Category, Location
from auth import role_required
import pandas as pd
import io
from sqlalchemy import func

report_bp = Blueprint('report_bp', __name__, url_prefix='/api/reports')

@report_bp.route('/summary', methods=['GET'])
@role_required(['Admin', 'Staff', 'Viewer'])
def get_summary():
    # Total Assets
    total_assets = Asset.query.count()
    
    # By Category
    by_category = db.session.query(Asset.category, func.count(Asset.id)).group_by(Asset.category).all()
    
    # By Status
    by_status = db.session.query(Asset.status, func.count(Asset.id)).group_by(Asset.status).all()
    
    # Maintenance Costs (Total)
    total_maintenance_cost = db.session.query(func.sum(MaintenanceLog.cost)).scalar() or 0
    
    return jsonify({
        'total_assets': total_assets,
        'by_category': dict(by_category),
        'by_status': dict(by_status),
        'total_maintenance_cost': total_maintenance_cost
    })

@report_bp.route('/export/excel', methods=['GET'])
@role_required(['Admin', 'Staff'])
def export_excel():
    assets = Asset.query.all()
    data = []
    for a in assets:
        d = a.to_dict()
        # Flatten specs for excel
        specs = d.pop('specs', {})
        for k, v in specs.items():
            d[f'spec_{k}'] = v
        data.append(d)
        
    df = pd.DataFrame(data)
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Assets')
        
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name='inventory_report.xlsx'
    )