from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json

db = SQLAlchemy()

class Department(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(10), unique=True, nullable=False)  # 'CE'
    name = db.Column(db.String(100), nullable=False)  # 'Computer Engineering'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    locations = db.relationship('Location', backref='department', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'code': self.code,
            'name': self.name
        }

class Category(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    fields = db.Column(db.Text) # JSON list of field names e.g. ["cpu", "ram"]

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'fields': json.loads(self.fields) if self.fields else []
        }

class Location(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    department_id = db.Column(db.Integer, db.ForeignKey('department.id'), nullable=False)
    floor_code = db.Column(db.String(10), nullable=False)  # 'GF'
    room_code = db.Column(db.String(20), nullable=False)   # 'LAB1'
    room_type = db.Column(db.String(50))                   # 'Lab'
    full_path = db.Column(db.String(100), unique=True)     # 'CE/GF/LAB1'
    description = db.Column(db.String(200))

    assets = db.relationship('Asset', backref='location', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'department_id': self.department_id,
            'floor_code': self.floor_code,
            'room_code': self.room_code,
            'room_type': self.room_type,
            'full_path': self.full_path,
            'description': self.description
        }

class Asset(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    sku_id = db.Column(db.String(50), unique=True, nullable=False) # 'SVIT/CPU/2026/001'
    category = db.Column(db.String(50), nullable=False)            # 'Computer'
    type_code = db.Column(db.String(20))                           # 'CPU'
    purchase_year = db.Column(db.String(4))                        # '2026'
    serial_number = db.Column(db.String(50))                       # '001'
    make = db.Column(db.String(50))                                # 'Dell'
    model = db.Column(db.String(50))                               # 'Precision 3620'
    specs = db.Column(db.Text)                                     # JSON string
    current_location_id = db.Column(db.Integer, db.ForeignKey('location.id'))
    status = db.Column(db.String(20), default='Working')           # 'Working'|'Repair'|'Obsolete'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'sku_id': self.sku_id,
            'category': self.category,
            'type_code': self.type_code,
            'purchase_year': self.purchase_year,
            'serial_number': self.serial_number,
            'make': self.make,
            'model': self.model,
            'specs': json.loads(self.specs) if self.specs else {},
            'current_location_id': self.current_location_id,
            'location_path': self.location.full_path if self.location else None,
            'department_code': self.get_department_code(),
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
    
    def get_department_code(self):
        """Get department code from asset's location"""
        if self.location and self.location.department:
            return self.location.department.code
        return None

class AssetLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    asset_sku = db.Column(db.String(50), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    action = db.Column(db.String(50), nullable=False) # 'PURCHASED'|'TRANSFERRED'|'MAINTENANCE'|'STATUS_UPDATE'
    old_location = db.Column(db.String(100))
    new_location = db.Column(db.String(100))
    old_status = db.Column(db.String(20))
    new_status = db.Column(db.String(20))
    details = db.Column(db.String(200))
    remarks = db.Column(db.String(200)) # Reason for transfer
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'asset_sku': self.asset_sku,
            'user_id': self.user_id,
            'action': self.action,
            'old_location': self.old_location,
            'new_location': self.new_location,
            'old_status': self.old_status,
            'new_status': self.new_status,
            'details': self.details,
            'remarks': self.remarks,
            'timestamp': self.timestamp.isoformat()
        }

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=True) # Now optional
    password_hash = db.Column(db.String(128))
    visible_password = db.Column(db.String(128)) # Storing plain text as requested
    role = db.Column(db.String(20), nullable=False) # 'Admin'|'Staff'|'Viewer'
    dept_code = db.Column(db.String(10)) # Legacy field, kept for backward compatibility
    authorized_departments = db.Column(db.Text) # JSON array of department codes ['CE', 'IT']

    def to_dict(self):
        try:
            authorized_depts = json.loads(self.authorized_departments) if self.authorized_departments else []
        except (AttributeError, TypeError):
            # Column doesn't exist yet or is None
            authorized_depts = []
        
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'visible_password': self.visible_password,
            'role': self.role,
            'dept_code': self.dept_code,
            'authorized_departments': authorized_depts
        }
    
    def get_authorized_departments(self):
        """Get list of authorized department codes"""
        if self.role == 'Admin':
            return None  # Admin has access to all departments
        
        try:
            if self.authorized_departments:
                return json.loads(self.authorized_departments)
        except (AttributeError, TypeError):
            pass
        
        # Fallback to legacy dept_code for backward compatibility
        if self.dept_code:
            return [self.dept_code]
        return []
    
    def has_department_access(self, dept_code):
        """Check if user has access to a specific department"""
        if self.role == 'Admin':
            return True
        authorized = self.get_authorized_departments()
        return dept_code in authorized if authorized else False

class MaintenanceLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('asset.id'), nullable=False)
    maintenance_type = db.Column(db.String(50), nullable=False) # 'Repair', 'Upgrade', 'Check'
    description = db.Column(db.Text)
    cost = db.Column(db.Float, default=0.0)
    vendor = db.Column(db.String(100))
    performed_by = db.Column(db.String(100)) # Username or 'External'
    date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship
    asset = db.relationship('Asset', backref=db.backref('maintenance_logs', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'asset_id': self.asset_id,
            'maintenance_type': self.maintenance_type,
            'description': self.description,
            'cost': self.cost,
            'vendor': self.vendor,
            'performed_by': self.performed_by,
            'date': self.date.isoformat()
        }