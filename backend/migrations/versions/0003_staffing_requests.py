"""staffing requests on the service (1 Dec 2026)

The program manager's requests for cover used to live in each browser
(ripple-ui/src/staffing.ts). They move to the service so a request reaches the
team manager on any computer. See models.StaffingRequest.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-01
"""
from alembic import op
import sqlalchemy as sa


revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('staffing_requests',
    sa.Column('request_id', sa.String(length=20), nullable=False),
    sa.Column('project_id', sa.String(length=20), nullable=False),
    sa.Column('plan_id', sa.String(length=20), nullable=True),
    sa.Column('person_id', sa.String(length=20), nullable=False),
    sa.Column('team_id', sa.String(length=20), nullable=True),
    sa.Column('covers_person_id', sa.String(length=20), nullable=True),
    sa.Column('reason', sa.String(length=40), nullable=True),
    sa.Column('moved_to', sa.String(length=160), nullable=True),
    sa.Column('weeks', sa.JSON(), nullable=False),
    sa.Column('hours', sa.Float(), nullable=False),
    sa.Column('note', sa.Text(), nullable=True),
    sa.Column('state', sa.String(length=20), nullable=False),
    sa.Column('requested_by', sa.String(length=20), nullable=False),
    sa.Column('requested_at', sa.DateTime(), nullable=False),
    sa.Column('decided_by', sa.String(length=20), nullable=True),
    sa.Column('decided_at', sa.DateTime(), nullable=True),
    sa.Column('allocation_ids', sa.JSON(), nullable=True),
    sa.CheckConstraint('hours > 0', name='ck_staffing_hours'),
    sa.CheckConstraint("state IN ('PENDING', 'APPROVED', 'DENIED')", name='ck_staffing_state'),
    sa.ForeignKeyConstraint(['covers_person_id'], ['persons.person_id'], ),
    sa.ForeignKeyConstraint(['person_id'], ['persons.person_id'], ),
    sa.ForeignKeyConstraint(['plan_id'], ['resource_plans.plan_id'], ),
    sa.ForeignKeyConstraint(['project_id'], ['projects.project_id'], ),
    sa.ForeignKeyConstraint(['team_id'], ['teams.team_id'], ),
    sa.PrimaryKeyConstraint('request_id')
    )
    op.create_index(op.f('ix_staffing_requests_person_id'), 'staffing_requests', ['person_id'], unique=False)
    op.create_index(op.f('ix_staffing_requests_project_id'), 'staffing_requests', ['project_id'], unique=False)
    op.create_index(op.f('ix_staffing_requests_team_id'), 'staffing_requests', ['team_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_staffing_requests_team_id'), table_name='staffing_requests')
    op.drop_index(op.f('ix_staffing_requests_project_id'), table_name='staffing_requests')
    op.drop_index(op.f('ix_staffing_requests_person_id'), table_name='staffing_requests')
    op.drop_table('staffing_requests')
