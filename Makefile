.PHONY: docs
docs:
	rm -R docs || true && \
	cp -R public docs
