from flask import Blueprint, jsonify, request
from models import db, Category
from auth import role_required
import json

category_bp = Blueprint('categories', __name__, url_prefix='/api/categories')

@category_bp.route('', methods=['GET'])
def get_categories():
    cats = Category.query.all()
    return jsonify([c.to_dict() for c in cats]), 200

@category_bp.route('', methods=['POST'])
@role_required(['Admin', 'Staff'])
def add_category():
    data = request.json
    try:
        if Category.query.filter_by(name=data['name']).first():
            return jsonify({'error': 'Category already exists'}), 400
            
        fields = data.get('fields', [])
        cat = Category(
            name=data['name'],
            fields=json.dumps(fields)
        )
        db.session.add(cat)
        db.session.commit()
        return jsonify(cat.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@category_bp.route('/<int:id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_category(id):
    cat = Category.query.get_or_404(id)
    try:
        db.session.delete(cat)
        db.session.commit()
        return jsonify({'message': 'Category deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@category_bp.route('/<int:id>/purge', methods=['DELETE'])
@role_required(['Admin'])
def purge_category(id):
    cat = Category.query.get_or_404(id)
    try:
        from models import Asset
        # Atomic transaction: Delete all assets and then category
        Asset.query.filter_by(category=cat.name).delete(synchronize_session=False)
        db.session.delete(cat)
        db.session.commit()
        return jsonify({'message': f'Category {cat.name} and all assets purged successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@category_bp.route('/<int:id>', methods=['PUT'])
@role_required(['Admin'])
def update_category(id):
    cat = Category.query.get_or_404(id)
    data = request.json
    try:
        new_name = data.get('name')
        if new_name and new_name != cat.name:
            if Category.query.filter_by(name=new_name).first():
                return jsonify({'error': 'Category name already exists'}), 400
            cat.name = new_name
            
        if 'fields' in data:
            cat.fields = json.dumps(data['fields'])
            
        db.session.commit()
        return jsonify(cat.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400