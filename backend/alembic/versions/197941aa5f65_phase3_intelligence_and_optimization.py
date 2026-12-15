"""phase3 intelligence and optimization

Revision ID: 197941aa5f65
Revises: be69b66357dc
Create Date: 2026-12-04 13:54:25.889156
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '197941aa5f65'
down_revision: Union[str, Sequence[str], None] = 'be69b66357dc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('books', sa.Column('tags', sa.JSON(), nullable=True))

    op.create_table(
        'campus_rooms',
        sa.Column('code', sa.String(length=32), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('room_type', sa.String(length=24), nullable=False),
        sa.Column('capacity', sa.Integer(), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=True),
        sa.PrimaryKeyConstraint('code'),
    )
    op.create_table(
        'co_attainment_snapshots',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('co_code', sa.String(length=16), nullable=False),
        sa.Column('target_threshold_pct', sa.Float(), nullable=False),
        sa.Column('direct_attainment_pct', sa.Float(), nullable=False),
        sa.Column('indirect_attainment_pct', sa.Float(), nullable=False),
        sa.Column('final_attainment_pct', sa.Float(), nullable=False),
        sa.Column('attainment_level', sa.Integer(), nullable=False),
        sa.Column('students_above_threshold', sa.Integer(), nullable=False),
        sa.Column('total_students', sa.Integer(), nullable=False),
        sa.Column('po_contributions', sa.JSON(), nullable=False),
        sa.Column('computed_at', sa.String(length=64), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_co_attainment_snapshots_department_code'), 'co_attainment_snapshots', ['department_code'], unique=False)
    op.create_index(op.f('ix_co_attainment_snapshots_subject_code'), 'co_attainment_snapshots', ['subject_code'], unique=False)

    op.create_table(
        'course_outcomes',
        sa.Column('id', sa.String(length=48), nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('co_code', sa.String(length=16), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('bloom_level', sa.String(length=24), nullable=False),
        sa.Column('target_threshold_pct', sa.Float(), nullable=False),
        sa.Column('target_student_pct', sa.Float(), nullable=False),
        sa.Column('po_mappings', sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(['subject_code'], ['subjects.code'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_course_outcomes_subject_code'), 'course_outcomes', ['subject_code'], unique=False)

    op.create_table(
        'co_assessment_mappings',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('assessment_name', sa.String(length=64), nullable=False),
        sa.Column('assessment_type', sa.String(length=24), nullable=False),
        sa.Column('question_no', sa.String(length=32), nullable=False),
        sa.Column('co_code', sa.String(length=16), nullable=False),
        sa.Column('max_marks', sa.Float(), nullable=False),
        sa.ForeignKeyConstraint(['subject_code'], ['subjects.code'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_co_assessment_mappings_subject_code'), 'co_assessment_mappings', ['subject_code'], unique=False)

    op.create_table(
        'co_student_scores',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('mapping_id', sa.Integer(), nullable=False),
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('obtained_marks', sa.Float(), nullable=False),
        sa.ForeignKeyConstraint(['mapping_id'], ['co_assessment_mappings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('mapping_id', 'student_reg_no', name='uq_co_mapping_student'),
    )
    op.create_index(op.f('ix_co_student_scores_mapping_id'), 'co_student_scores', ['mapping_id'], unique=False)
    op.create_index(op.f('ix_co_student_scores_student_reg_no'), 'co_student_scores', ['student_reg_no'], unique=False)

    op.create_table(
        'faculty_constraints',
        sa.Column('faculty_id', sa.String(length=32), nullable=False),
        sa.Column('max_weekly_hours', sa.Integer(), nullable=False),
        sa.Column('min_weekly_hours', sa.Integer(), nullable=False),
        sa.Column('preferred_subjects', sa.JSON(), nullable=False),
        sa.Column('unavailable_slots', sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(['faculty_id'], ['faculty.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('faculty_id'),
    )
    op.create_table(
        'student_prediction_snapshots',
        sa.Column('id', sa.String(length=48), nullable=False),
        sa.Column('student_reg_no', sa.String(length=32), nullable=False),
        sa.Column('predicted_gpa', sa.Float(), nullable=False),
        sa.Column('pass_risk_probability', sa.Float(), nullable=False),
        sa.Column('academic_risk_level', sa.String(length=16), nullable=False),
        sa.Column('projected_attendance_pct', sa.Float(), nullable=False),
        sa.Column('attendance_shortage_risk', sa.String(length=16), nullable=False),
        sa.Column('classes_needed_for_75', sa.Integer(), nullable=False),
        sa.Column('explanation', sa.JSON(), nullable=False),
        sa.Column('model_metadata', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.String(length=64), nullable=False),
        sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_student_prediction_snapshots_student_reg_no'), 'student_prediction_snapshots', ['student_reg_no'], unique=False)

    op.create_table(
        'workload_allocations',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('run_id', sa.String(length=32), nullable=False),
        sa.Column('department_code', sa.String(length=16), nullable=False),
        sa.Column('faculty_id', sa.String(length=32), nullable=False),
        sa.Column('faculty_name', sa.String(length=120), nullable=False),
        sa.Column('subject_code', sa.String(length=24), nullable=False),
        sa.Column('subject_name', sa.String(length=128), nullable=False),
        sa.Column('section', sa.String(length=8), nullable=False),
        sa.Column('weekly_hours', sa.Integer(), nullable=False),
        sa.Column('is_lab', sa.Boolean(), nullable=False),
        sa.Column('affinity_score', sa.Float(), nullable=False),
        sa.Column('created_at', sa.String(length=64), nullable=False),
        sa.ForeignKeyConstraint(['faculty_id'], ['faculty.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_workload_allocations_department_code'), 'workload_allocations', ['department_code'], unique=False)
    op.create_index(op.f('ix_workload_allocations_run_id'), 'workload_allocations', ['run_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_workload_allocations_run_id'), table_name='workload_allocations')
    op.drop_index(op.f('ix_workload_allocations_department_code'), table_name='workload_allocations')
    op.drop_table('workload_allocations')
    op.drop_index(op.f('ix_student_prediction_snapshots_student_reg_no'), table_name='student_prediction_snapshots')
    op.drop_table('student_prediction_snapshots')
    op.drop_table('faculty_constraints')
    op.drop_index(op.f('ix_co_student_scores_student_reg_no'), table_name='co_student_scores')
    op.drop_index(op.f('ix_co_student_scores_mapping_id'), table_name='co_student_scores')
    op.drop_table('co_student_scores')
    op.drop_index(op.f('ix_co_assessment_mappings_subject_code'), table_name='co_assessment_mappings')
    op.drop_table('co_assessment_mappings')
    op.drop_index(op.f('ix_course_outcomes_subject_code'), table_name='course_outcomes')
    op.drop_table('course_outcomes')
    op.drop_index(op.f('ix_co_attainment_snapshots_subject_code'), table_name='co_attainment_snapshots')
    op.drop_index(op.f('ix_co_attainment_snapshots_department_code'), table_name='co_attainment_snapshots')
    op.drop_table('co_attainment_snapshots')
    op.drop_table('campus_rooms')
    op.drop_column('books', 'tags')
