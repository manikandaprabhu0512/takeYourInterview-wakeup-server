import {
  AutoScalingClient,
  DescribeAutoScalingGroupsCommand,
  SetDesiredCapacityCommand,
} from "@aws-sdk/client-auto-scaling";

const asg = new AutoScalingClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

export async function startASGInstance() {
  const command = new DescribeAutoScalingGroupsCommand({
    AutoScalingGroupNames: [process.env.ASG_NAME],
  });
  console.log("Processed ASG...");

  const response = await asg.send(command);
  console.log("Response: ", response);

  const group = response.AutoScalingGroups[0];

  return {
    desired: group.DesiredCapacity,
    min: group.MinSize,
    max: group.MaxSize,
    instances: group.Instances.length,
    running: group.Instances.filter((i) => i.LifecycleState === "InService")
      .length,
  };
}

export async function wakeUpASG() {
  const { running } = await startASGInstance();

  console.log("Running: ", running);

  if (running > 0) {
    return {
      status: "already_running",
      message: "ASG already has running instances",
    };
  }

  const command = new SetDesiredCapacityCommand({
    AutoScalingGroupName: process.env.ASG_NAME,
    DesiredCapacity: 1,
    HonorCooldown: false,
  });

  console.log("Command: ", command);

  await asg.send(command);

  return {
    status: "starting",
    message: "Instance launching. Ready in ~2-5 minutes.",
  };
}

export async function sleepASG() {
  const command = new SetDesiredCapacityCommand({
    AutoScalingGroupName: process.env.ASG_NAME,
    DesiredCapacity: 0,
    HonorCooldown: false,
  });

  await asg.send(command);

  return { status: "stopped" };
}
