from flask import Blueprint, jsonify, request
from auth import role_required, get_jwt_identity
from services.excel_service import import_assets_from_excel, import_departments_from_excel
import os
from werkzeug.utils import secure_filename

import_bp = Blueprint('import', __name__, url_prefix='/api/import')

UPLOAD_FOLDER = 'temp_uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

@import_bp.route('/departments', methods=['POST'])
@role_required(['Admin'])
def import_departments():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file:
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)
        
        success, errors = import_departments_from_excel(filepath)
        
        # Cleanup
        os.remove(filepath)
        
        return jsonify({
            'message': f"Imported {success} locations",
            'errors': errors
        }), 200 if success > 0 else 400

@import_bp.route('/<category>', methods=['POST'])
@role_required(['Admin', 'Staff'])
def import_category(category):
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file:
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)
        
        user_id = get_jwt_identity()
        success, errors = import_assets_from_excel(filepath, category, user_id)
        
        # Cleanup
        os.remove(filepath)
        
        return jsonify({
            'message': f"Imported {success} assets",
            'errors': errors
        }), 200 if success > 0 else 400