import logging


def get_logger(name: str = "accessone") -> logging.Logger:
    """
    Creates a structured logger configured to avoid printing sensitive payloads.
    Never pass API keys, passwords, JWTs, or raw user audio/images into log calls.
    """
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter(
            "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
    return logger
