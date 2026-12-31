#!/bin/bash
# me.sh COMMAND ... : the place of the one who leads the work: does not wait for the team
exec 9>/tmp/place0; flock 9; "$@"
