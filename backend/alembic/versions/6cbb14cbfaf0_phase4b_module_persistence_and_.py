"""phase4b module persistence and notifications

Revision ID: 6cbb14cbfaf0
Revises: 810acd9a7d29
Create Date: 2026-12-04 14:39:47.008391
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '6cbb14cbfaf0'
down_revision: Union[str, Sequence[str], None] = '810acd9a7d29'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)

    existing_notif_cols = {c['name'] for c in insp.get_columns('notifications')}
    if 'target_role' not in existing_notif_cols:
        op.add_column('notifications', sa.Column('target_role', sa.String(length=32), nullable=True))
    if 'target_reg_no' not in existing_notif_cols:
        op.add_column('notifications', sa.Column('target_reg_no', sa.String(length=32), nullable=True))
    if 'department_code' not in existing_notif_cols:
        op.add_column('notifications', sa.Column('department_code', sa.String(length=16), nullable=True))
    if 'priority' not in existing_notif_cols:
        op.add_column('notifications', sa.Column('priority', sa.String(length=16), nullable=True))
    if 'created_by' not in existing_notif_cols:
        op.add_column('notifications', sa.Column('created_by', sa.String(length=64), nullable=True))

    existing_notif_idx = {i['name'] for i in insp.get_indexes('notifications')}
    if op.f('ix_notifications_department_code') not in existing_notif_idx:
        op.create_index(op.f('ix_notifications_department_code'), 'notifications', ['department_code'], unique=False)
    if op.f('ix_notifications_target_reg_no') not in existing_notif_idx:
        op.create_index(op.f('ix_notifications_target_reg_no'), 'notifications', ['target_reg_no'], unique=False)
    if op.f('ix_notifications_target_role') not in existing_notif_idx:
        op.create_index(op.f('ix_notifications_target_role'), 'notifications', ['target_role'], unique=False)
    if 'ix_notifications_targets' not in existing_notif_idx:
        op.create_index('ix_notifications_targets', 'notifications', ['target_role', 'department_code', 'target_reg_no'], unique=False)

    if not insp.has_table('notification_reads'):
        op.create_table(
            'notification_reads',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('notification_id', sa.String(length=32), nullable=False),
            sa.Column('user_id', sa.String(length=32), nullable=False),
            sa.Column('read_at', sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(['notification_id'], ['notifications.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('notification_id', 'user_id', name='uq_notification_user_read'),
        )
        op.create_index(op.f('ix_notification_reads_notification_id'), 'notification_reads', ['notification_id'], unique=False)
        op.create_index(op.f('ix_notification_reads_user_id'), 'notification_reads', ['user_id'], unique=False)

    if not insp.has_table('research_records'):
        op.create_table(
            'research_records',
            sa.Column('id', sa.String(length=32), nullable=False),
            sa.Column('title', sa.String(length=240), nullable=False),
            sa.Column('type', sa.String(length=32), nullable=False),
            sa.Column('author', sa.String(length=120), nullable=False),
            sa.Column('department_code', sa.String(length=16), nullable=False),
            sa.Column('year', sa.Integer(), nullable=False),
            sa.Column('created_at', sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(['department_code'], ['departments.code']),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_research_records_department_code'), 'research_records', ['department_code'], unique=False)

    if not insp.has_table('campus_events'):
        op.create_table(
            'campus_events',
            sa.Column('id', sa.String(length=32), nullable=False),
            sa.Column('title', sa.String(length=200), nullable=False),
            sa.Column('type', sa.String(length=64), nullable=False),
            sa.Column('date', sa.String(length=32), nullable=False),
            sa.Column('venue', sa.String(length=120), nullable=False),
            sa.Column('description', sa.Text(), nullable=False),
            sa.Column('organizer', sa.String(length=120), nullable=False),
            sa.Column('status', sa.String(length=24), nullable=False),
            sa.PrimaryKeyConstraint('id'),
        )

    if not insp.has_table('event_registrations'):
        op.create_table(
            'event_registrations',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('event_id', sa.String(length=32), nullable=False),
            sa.Column('student_reg_no', sa.String(length=32), nullable=False),
            sa.Column('registered_at', sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(['event_id'], ['campus_events.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('event_id', 'student_reg_no', name='uq_event_student'),
        )
        op.create_index(op.f('ix_event_registrations_event_id'), 'event_registrations', ['event_id'], unique=False)
        op.create_index(op.f('ix_event_registrations_student_reg_no'), 'event_registrations', ['student_reg_no'], unique=False)

    if not insp.has_table('student_clubs'):
        op.create_table(
            'student_clubs',
            sa.Column('id', sa.String(length=32), nullable=False),
            sa.Column('name', sa.String(length=120), nullable=False),
            sa.Column('category', sa.String(length=64), nullable=False),
            sa.Column('coordinator', sa.String(length=120), nullable=False),
            sa.Column('members_count', sa.Integer(), nullable=False),
            sa.Column('description', sa.Text(), nullable=False),
            sa.PrimaryKeyConstraint('id'),
        )

    if not insp.has_table('club_memberships'):
        op.create_table(
            'club_memberships',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('club_id', sa.String(length=32), nullable=False),
            sa.Column('student_reg_no', sa.String(length=32), nullable=False),
            sa.Column('joined_at', sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(['club_id'], ['student_clubs.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['student_reg_no'], ['students.register_no'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('club_id', 'student_reg_no', name='uq_club_student'),
        )
        op.create_index(op.f('ix_club_memberships_club_id'), 'club_memberships', ['club_id'], unique=False)
        op.create_index(op.f('ix_club_memberships_student_reg_no'), 'club_memberships', ['student_reg_no'], unique=False)

    if not insp.has_table('institution_settings'):
        op.create_table(
            'institution_settings',
            sa.Column('id', sa.String(length=32), nullable=False),
            sa.Column('institution_name', sa.String(length=160), nullable=False),
            sa.Column('academic_year', sa.String(length=32), nullable=False),
            sa.Column('current_semester_mode', sa.String(length=16), nullable=False),
            sa.Column('attendance_threshold_pct', sa.Float(), nullable=False),
            sa.Column('updated_at', sa.String(length=64), nullable=False),
            sa.Column('updated_by', sa.String(length=64), nullable=True),
            sa.PrimaryKeyConstraint('id'),
        )


def downgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)

    if insp.has_table('institution_settings'):
        op.drop_table('institution_settings')
    if insp.has_table('club_memberships'):
        op.drop_index(op.f('ix_club_memberships_student_reg_no'), table_name='club_memberships')
        op.drop_index(op.f('ix_club_memberships_club_id'), table_name='club_memberships')
        op.drop_table('club_memberships')
    if insp.has_table('student_clubs'):
        op.drop_table('student_clubs')
    if insp.has_table('event_registrations'):
        op.drop_index(op.f('ix_event_registrations_student_reg_no'), table_name='event_registrations')
        op.drop_index(op.f('ix_event_registrations_event_id'), table_name='event_registrations')
        op.drop_table('event_registrations')
    if insp.has_table('campus_events'):
        op.drop_table('campus_events')
    if insp.has_table('research_records'):
        op.drop_index(op.f('ix_research_records_department_code'), table_name='research_records')
        op.drop_table('research_records')
    if insp.has_table('notification_reads'):
        op.drop_index(op.f('ix_notification_reads_user_id'), table_name='notification_reads')
        op.drop_index(op.f('ix_notification_reads_notification_id'), table_name='notification_reads')
        op.drop_table('notification_reads')

    existing_notif_idx = {i['name'] for i in insp.get_indexes('notifications')}
    if 'ix_notifications_targets' in existing_notif_idx:
        op.drop_index('ix_notifications_targets', table_name='notifications')
    if op.f('ix_notifications_target_role') in existing_notif_idx:
        op.drop_index(op.f('ix_notifications_target_role'), table_name='notifications')
    if op.f('ix_notifications_target_reg_no') in existing_notif_idx:
        op.drop_index(op.f('ix_notifications_target_reg_no'), table_name='notifications')
    if op.f('ix_notifications_department_code') in existing_notif_idx:
        op.drop_index(op.f('ix_notifications_department_code'), table_name='notifications')

    existing_notif_cols = {c['name'] for c in insp.get_columns('notifications')}
    for col in ('created_by', 'priority', 'department_code', 'target_reg_no', 'target_role'):
        if col in existing_notif_cols:
            op.drop_column('notifications', col)
