function scaff
  set -l first $argv[1]
  set -l rest $argv[2..-1]
  if test -z "$first"
    command scaff
    return $status
  end
  switch "$first"
    case . -list -ls -open -add -hot -zone -config -setup -stats -doctor -completion -complete -alias -update -help -version -h -v
      command scaff $first $rest
      return $status
  end
  switch "$first"
    case config new list ls create help version
      command scaff $first $rest
      return $status
  end

  set -l out (command scaff $first $rest 2>&1)
  set -l ec $status
  set -l last ""
  set -l run ""

  if test $ec -eq 0
    # find last line that is an existing directory (the resolved path)
    for i in (seq (count $out) -1 1)
      set -l l (string trim -- $out[$i] | string replace -r '^(["\'])(.*)\1$' '$2')
      if test -d "$l"
        set last "$l"
        break
      end
    end

    if test -n "$last"; and test -d "$last"
      # remember where we came from (skip for jump-back)
      if test "$first" != "-"; and test "$first" != "-back"
        command scaff -stack-push "$PWD" >/dev/null 2>&1
      end
      cd "$last"
      for l in $out
        if test "$l" != "$last"; and not string match -q '*__SCAFF_RUN__*' -- "$l"
          echo "$l" >&2
        end
        if string match -q '*__SCAFF_RUN__*' -- "$l"
          set run (string replace -r '.*__SCAFF_RUN__' '' -- "$l")
        end
      end
      if test -n "$run"
        echo "> $run" >&2
        eval $run
        return $status
      end
      return 0
    end
  end

  # failure or no cd: always surface output so the error is visible
  for l in $out
    if not string match -q '*__SCAFF_RUN__*' -- "$l"
      echo "$l"
    end
  end
  return $ec
end
