import os
from flask import Blueprint, send_file, request, jsonify, current_app
from auth import role_required
from models import db
import shutil
from datetime import datetime

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

DB_FILENAME = 'svit_inventory.db'

@admin_bp.route('/backup', methods=['GET'])
@role_required(['Admin'])
def backup_database():
    """Download a backup of the current database"""
    try:
        db_path = os.path.join(current_app.root_path, DB_FILENAME)
        if not os.path.exists(db_path):
            # Try looking in instance folder if not found (standard flask path)
            db_path = os.path.join(current_app.instance_path, DB_FILENAME)
            
        if not os.path.exists(db_path):
            # Try absolute path based on config if possible, or just fail
            return jsonify({'error': 'Database file not found'}), 404

        # Create a timestamped name for the download
        timestamp = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
        download_name = f"svit_inventory_backup_{timestamp}.db"

        return send_file(
            db_path,
            as_attachment=True,
            download_name=download_name,
            mimetype='application/x-sqlite3'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/restore', methods=['POST'])
@role_required(['Admin'])
def restore_database():
    """Restore database from an uploaded file"""
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    try:
        # Determine DB path
        db_path = os.path.join(current_app.root_path, DB_FILENAME)
        # Note: If using instance folder, adjust here. Assuming root based on Config.
        
        # Create a backup of the CURRENT database before overwriting
        if os.path.exists(db_path):
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_path = f"{db_path}.{timestamp}.bak"
            shutil.copy2(db_path, backup_path)
        
        # Save the new file
        file.save(db_path)
        
        # Verification (Optional: Check if it's a valid SQLite file)
        # For now, we assume it is.
        
        return jsonify({'message': 'Database restored successfully. Previous version backed up.', 'backup_path': f"{db_path}.{timestamp}.bak"}), 200

    except Exception as e:
        return jsonify({'error': f"Restore failed: {str(e)}"}), 500