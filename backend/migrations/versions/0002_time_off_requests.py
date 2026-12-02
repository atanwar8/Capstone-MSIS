"""time-off requests on the service (1 Dec 2026)

Requests for time away used to live in each browser (ripple-ui/src/timeoff.ts).
They move to the service so a request reaches the team manager on any computer
and a demo can start with one waiting. See models.TimeOffRequest.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-01
"""
from alembic import op
import sqlalchemy as sa


revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('time_off_requests',
    sa.Column('request_id', sa.String(length=20), nullable=False),
    sa.Column('person_id', sa.String(length=20), nullable=False),
    sa.Column('team_id', sa.String(length=20), nullable=True),
    sa.Column('from_date', sa.Date(), nullable=False),
    sa.Column('to_date', sa.Date(), nullable=False),
    sa.Column('reason', sa.String(length=30), nullable=False),
    sa.Column('fraction', sa.Float(), nullable=False),
    sa.Column('note', sa.Text(), nullable=True),
    sa.Column('state', sa.String(length=20), nullable=False),
    sa.Column('requested_at', sa.DateTime(), nullable=False),
    sa.Column('decided_by', sa.String(length=20), nullable=True),
    sa.Column('decided_at', sa.DateTime(), nullable=True),
    sa.Column('availability_id', sa.String(length=20), nullable=True),
    sa.CheckConstraint('fraction >= 0 AND fraction <= 1', name='ck_time_off_fraction'),
    sa.CheckConstraint('to_date >= from_date', name='ck_time_off_dates'),
    sa.CheckConstraint("state IN ('PENDING', 'APPROVED', 'DENIED')", name='ck_time_off_state'),
    sa.ForeignKeyConstraint(['availability_id'], ['availability.availability_id'], ),
    sa.ForeignKeyConstraint(['person_id'], ['persons.person_id'], ),
    sa.ForeignKeyConstraint(['team_id'], ['teams.team_id'], ),
    sa.PrimaryKeyConstraint('request_id')
    )
    op.create_index(op.f('ix_time_off_requests_person_id'), 'time_off_requests', ['person_id'], unique=False)
    op.create_index(op.f('ix_time_off_requests_team_id'), 'time_off_requests', ['team_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_time_off_requests_team_id'), table_name='time_off_requests')
    op.drop_index(op.f('ix_time_off_requests_person_id'), table_name='time_off_requests')
    op.drop_table('time_off_requests')
