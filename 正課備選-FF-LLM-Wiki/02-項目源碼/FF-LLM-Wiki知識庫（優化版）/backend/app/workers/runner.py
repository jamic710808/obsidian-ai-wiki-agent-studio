from __future__ import annotations

import asyncio

from sqlalchemy import select

from app.db.models import CompileRun
from app.db.session import session_factory

_tasks: set[asyncio.Task] = set()


def schedule_compile(run_id: str) -> None:
    from app.services.compilation import execute_compile_run

    task = asyncio.create_task(execute_compile_run(run_id), name=f"compile:{run_id}")
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)


def mark_interrupted_runs() -> int:
    with session_factory()() as session:
        runs = session.scalars(
            select(CompileRun).where(CompileRun.status.in_(["queued", "running", "publishing"]))
        ).all()
        for run in runs:
            run.status = "interrupted"
            run.error_code = "process_interrupted"
            run.error_message = "上次處理進程已中斷，可以從失敗任務重新處理"
        session.commit()
        return len(runs)


async def stop_tasks() -> None:
    for task in tuple(_tasks):
        task.cancel()
    if _tasks:
        await asyncio.gather(*tuple(_tasks), return_exceptions=True)
