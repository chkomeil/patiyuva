from collections import deque
from threading import Lock
from time import monotonic

from fastapi import HTTPException

attempts = {}
lock = Lock()


def limit_ip(ip):
    with lock:
        now = monotonic()
        for key in list(attempts):
            if attempts[key][-1] <= now - 60:
                del attempts[key]
        times = attempts.setdefault(ip, deque())
        while times and times[0] <= now - 60:
            times.popleft()
        if len(times) >= 20:
            raise HTTPException(
                429, "Çok fazla deneme, lütfen biraz sonra tekrar deneyin."
            )
        times.append(now)
