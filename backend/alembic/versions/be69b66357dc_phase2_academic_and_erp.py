"""phase2 academic and erp

Revision ID: be69b66357dc
Revises: a47166394d22
Create Date: 2026-12-04 13:39:35.974840
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'be69b66357dc'
down_revision: Union[str, Sequence[str], None] = 'a47166394d22'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'admission_applications',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('applicant_name', sa.String(length=120), nullable=False),
        sa.Column('email', sa.String(length=160), nullable=False),
        sa.Column('phone', sa.String(length=32), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('program', sa.String(length=64), nullable=False),
        sa.Column('tenth_marks', sa.Float(), nullable=False),
        sa.Column('twelfth_marks', sa.Float(), nullable=False),
        sa.Column('status', sa.String(length=24), nullable=False),
        sa.Column('applied_date', sa.String(length=32), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'bus_routes',
        sa.Column('bus_no', sa.String(length=16), nullable=False),
        sa.Column('driver', sa.String(length=120), nullable=False),
        sa.Column('route', sa.String(length=120), nullable=False),
        sa.Column('stops', sa.JSON(), nullable=False),
        sa.Column('capacity', sa.Integer(), nullable=False),
        sa.Column('occupied', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('bus_no'),
    )
    op.create_table(
        'hostel_blocks',
        sa.Column('block', sa.String(length=32), nullable=False),
        sa.Column('type', sa.String(length=16), nullable=False),
        sa.Column('capacity', sa.Integer(), nullable=False),
        sa.Column('occupied', sa.Integer(), nullable=False),
        sa.Column('warden', sa.String(length=120), nullable=False),
        sa.PrimaryKeyConstraint('block'),
    )
    op.create_table(
        'inventory_items',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('name', sa.String(length=160), nullable=False),
        sa.Column('category', sa.String(length=64), nullable=False),
        sa.Column('asset_id', sa.String(length=64), nullable=False),
        sa.Column('location', sa.String(length=120), nullable=False),
        sa.Column('condition', sa.String(length=24), nullable=False),
        sa.Column('quantity', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('asset_id'),
    )
    op.create_table(
        'maintenance_requests',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('category', sa.String(length=64), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('location', sa.String(length=120), nullable=False),
        sa.Column('status', sa.String(length=24), nullable=False),
        sa.Column('reported_date', sa.String(length=32), nullable=False),
        sa.Column('assigned_to', sa.String(length=120), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'attendance_sessions',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('year', sa.Integer(), nullable=False),
        sa.Column('semester', sa.Integer(), nullable=False),
        sa.Column('section', sa.String(length=8), nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('faculty_username', sa.String(length=64), nullable=False),
        sa.Column('date', sa.String(length=32), nullable=False),
        sa.Column('period', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('created_at', sa.String(length=64), nullable=False),
        sa.Column('ended_at', sa.String(length=64), nullable=True),
        sa.ForeignKeyConstraint(['department_code'], ['departments.code']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_attendance_sessions_date'), 'attendance_sessions', ['date'], unique=False)
    op.create_index(op.f('ix_attendance_sessions_department_code'), 'attendance_sessions', ['department_code'], unique=False)
    op.create_index(op.f('ix_attendance_sessions_subject_code'), 'attendance_sessions', ['subject_code'], unique=False)

    op.create_table(
        'attendance_records',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('session_id', sa.String(length=32), nullable=False),
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('student_name', sa.String(length=120), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('marked_via', sa.String(length=16), nullable=False),
        sa.Column('marked_at', sa.String(length=64), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['attendance_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id', 'student_reg_no', name='uq_attendance_session_student'),
    )
    op.create_index(op.f('ix_attendance_records_session_id'), 'attendance_records', ['session_id'], unique=False)
    op.create_index(op.f('ix_attendance_records_student_reg_no'), 'attendance_records', ['student_reg_no'], unique=False)

    op.create_table(
        'exam_schedules',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('title', sa.String(length=160), nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('subject_name', sa.String(length=128), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('semester', sa.Integer(), nullable=False),
        sa.Column('exam_date', sa.String(length=32), nullable=False),
        sa.Column('time', sa.String(length=32), nullable=False),
        sa.Column('hall', sa.String(length=64), nullable=False),
        sa.Column('mode', sa.String(length=16), nullable=False),
        sa.Column('max_marks', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.ForeignKeyConstraint(['department_code'], ['departments.code']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_exam_schedules_department_code'), 'exam_schedules', ['department_code'], unique=False)
    op.create_index(op.f('ix_exam_schedules_subject_code'), 'exam_schedules', ['subject_code'], unique=False)

    op.create_table(
        'assignments',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('subject', sa.String(length=32), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('semester', sa.Integer(), nullable=False),
        sa.Column('section', sa.String(length=8), nullable=False),
        sa.Column('due_date', sa.String(length=32), nullable=False),
        sa.Column('faculty', sa.String(length=120), nullable=False),
        sa.Column('max_marks', sa.Integer(), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(['department_code'], ['departments.code']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_assignments_department_code'), 'assignments', ['department_code'], unique=False)
    op.create_index(op.f('ix_assignments_subject'), 'assignments', ['subject'], unique=False)

    op.create_table(
        'assignment_submissions',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('assignment_id', sa.String(length=32), nullable=False),
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('obtained_marks', sa.Integer(), nullable=True),
        sa.Column('submitted_at', sa.String(length=64), nullable=False),
        sa.Column('remarks', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['assignment_id'], ['assignments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('assignment_id', 'student_reg_no', name='uq_assignment_student'),
    )
    op.create_index(op.f('ix_assignment_submissions_assignment_id'), 'assignment_submissions', ['assignment_id'], unique=False)
    op.create_index(op.f('ix_assignment_submissions_student_reg_no'), 'assignment_submissions', ['student_reg_no'], unique=False)

    op.create_table(
        'fee_accounts',
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('student_name', sa.String(length=120), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('tuition_total', sa.Integer(), nullable=False),
        sa.Column('tuition_paid', sa.Integer(), nullable=False),
        sa.Column('exam_total', sa.Integer(), nullable=False),
        sa.Column('exam_paid', sa.Integer(), nullable=False),
        sa.Column('library_total', sa.Integer(), nullable=False),
        sa.Column('library_paid', sa.Integer(), nullable=False),
        sa.Column('lab_total', sa.Integer(), nullable=False),
        sa.Column('lab_paid', sa.Integer(), nullable=False),
        sa.Column('hostel_total', sa.Integer(), nullable=False),
        sa.Column('hostel_paid', sa.Integer(), nullable=False),
        sa.Column('transport_total', sa.Integer(), nullable=False),
        sa.Column('transport_paid', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('student_reg_no'),
    )
    op.create_index(op.f('ix_fee_accounts_department_code'), 'fee_accounts', ['department_code'], unique=False)

    op.create_table(
        'fee_payments',
        sa.Column('id', sa.String(length=32), nullable=False),
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('component', sa.String(length=32), nullable=False),
        sa.Column('amount', sa.Integer(), nullable=False),
        sa.Column('mode', sa.String(length=32), nullable=False),
        sa.Column('transaction_id', sa.String(length=64), nullable=False),
        sa.Column('paid_at', sa.String(length=64), nullable=False),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('transaction_id'),
    )
    op.create_index(op.f('ix_fee_payments_student_reg_no'), 'fee_payments', ['student_reg_no'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_fee_payments_student_reg_no'), table_name='fee_payments')
    op.drop_table('fee_payments')
    op.drop_index(op.f('ix_fee_accounts_department_code'), table_name='fee_accounts')
    op.drop_table('fee_accounts')
    op.drop_index(op.f('ix_assignment_submissions_student_reg_no'), table_name='assignment_submissions')
    op.drop_index(op.f('ix_assignment_submissions_assignment_id'), table_name='assignment_submissions')
    op.drop_table('assignment_submissions')
    op.drop_index(op.f('ix_assignments_subject'), table_name='assignments')
    op.drop_index(op.f('ix_assignments_department_code'), table_name='assignments')
    op.drop_table('assignments')
    op.drop_index(op.f('ix_exam_schedules_subject_code'), table_name='exam_schedules')
    op.drop_index(op.f('ix_exam_schedules_department_code'), table_name='exam_schedules')
    op.drop_table('exam_schedules')
    op.drop_index(op.f('ix_attendance_records_student_reg_no'), table_name='attendance_records')
    op.drop_index(op.f('ix_attendance_records_session_id'), table_name='attendance_records')
    op.drop_table('attendance_records')
    op.drop_index(op.f('ix_attendance_sessions_subject_code'), table_name='attendance_sessions')
    op.drop_index(op.f('ix_attendance_sessions_department_code'), table_name='attendance_sessions')
    op.drop_index(op.f('ix_attendance_sessions_date'), table_name='attendance_sessions')
    op.drop_table('attendance_sessions')
    op.drop_table('maintenance_requests')
    op.drop_table('inventory_items')
    op.drop_table('hostel_blocks')
    op.drop_table('bus_routes')
    op.drop_table('admission_applications')
