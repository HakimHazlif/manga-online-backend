CREATE OR REPLACE FUNCTION propagate_manga_comment_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Prevent recursive execution caused by the UPDATE below.
    IF current_setting(
        'app.propagating_manga_comment_status',
        true
    ) = 'on' THEN
        RETURN NEW;
    END IF;

    IF OLD.status IS DISTINCT FROM NEW.status THEN
        PERFORM set_config(
            'app.propagating_manga_comment_status',
            'on',
            true
        );

        WITH RECURSIVE descendants AS (
            SELECT id
            FROM manga_comment
            WHERE parent_id = NEW.id

            UNION ALL

            SELECT child.id
            FROM manga_comment child
            INNER JOIN descendants parent
                ON child.parent_id = parent.id
        )
        UPDATE manga_comment
        SET status = NEW.status
        WHERE id IN (
            SELECT id
            FROM descendants
        )
        AND status IS DISTINCT FROM NEW.status;

        PERFORM set_config(
            'app.propagating_manga_comment_status',
            'off',
            true
        );
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER manga_comment_status_propagation
AFTER UPDATE OF status ON manga_comment
FOR EACH ROW
EXECUTE FUNCTION propagate_manga_comment_status();